import crypto from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

export type UploadFolder = "avatars" | "logos" | "signatures" | "partners";

export interface StorageUploadResult {
  url: string;
  storage: "r2" | "local";
}

function sha256Hex(data: Buffer | string): string {
  return crypto.createHash("sha256").update(data).digest("hex");
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac("sha256", key).update(data, "utf8").digest();
}

function getR2Config() {
  const bucket = process.env.R2_BUCKET?.trim();
  const endpoint = process.env.R2_ENDPOINT?.trim()?.replace(/\/+$/, "");
  const publicUrl = process.env.R2_PUBLIC_URL?.trim()?.replace(/\/+$/, "");
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const region =
    process.env.R2_REGION?.trim() ||
    process.env.S3_REGION?.trim() ||
    "ap-northeast-1";

  if (bucket && endpoint && publicUrl && accessKeyId && secretAccessKey) {
    return { bucket, endpoint, publicUrl, accessKeyId, secretAccessKey, region };
  }
  return null;
}

/**
 * Uploads an image buffer to S3-compatible storage (Supabase Storage S3 / Cloudflare R2)
 * using AWS Signature Version 4 with explicit path-style addressing (`forcePathStyle: true`).
 */
async function uploadToR2(
  objectKey: string,
  buffer: Buffer,
  contentType: string,
  config: NonNullable<ReturnType<typeof getR2Config>>
): Promise<StorageUploadResult> {
  const region = config.region;
  const service = "s3";
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);

  const encodedKey = objectKey
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  const targetUrl = new URL(`${config.endpoint}/${config.bucket}/${encodedKey}`);
  const payloadHash = sha256Hex(buffer);
  const cacheControl = "public, max-age=31536000, immutable";

  const canonicalHeaders =
    `cache-control:${cacheControl}\n` +
    `content-type:${contentType}\n` +
    `host:${targetUrl.host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n`;

  const signedHeaders =
    "cache-control;content-type;host;x-amz-content-sha256;x-amz-date";

  const canonicalRequest = [
    "PUT",
    targetUrl.pathname,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = hmacSha256(`AWS4${config.secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  const kSigning = hmacSha256(kService, "aws4_request");
  const signature = crypto
    .createHmac("sha256", kSigning)
    .update(stringToSign, "utf8")
    .digest("hex");

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${config.accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const response = await fetch(targetUrl.toString(), {
    method: "PUT",
    headers: {
      "Cache-Control": cacheControl,
      "Content-Type": contentType,
      "x-amz-content-sha256": payloadHash,
      "x-amz-date": amzDate,
      Authorization: authorization,
    },
    body: new Uint8Array(buffer),
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    const bodyText = await response.text().catch(() => "");
    console.error("[R2 Upload Error]", response.status, bodyText);
    throw new Error("تعذر حفظ الصورة على خادم التخزين السحابي.");
  }

  return {
    url: `${config.publicUrl}/${encodedKey}`,
    storage: "r2",
  };
}

/**
 * Local development / Hostinger disk fallback storing files under /public/uploads/<folder>/<fileName>.
 */
async function uploadToLocalPublic(
  folder: UploadFolder,
  fileName: string,
  buffer: Buffer
): Promise<StorageUploadResult> {
  const safeFileName = path.basename(fileName);
  const targetDir = path.join(process.cwd(), "public", "uploads", folder);
  await mkdir(targetDir, { recursive: true });
  await writeFile(path.join(targetDir, safeFileName), buffer);

  return {
    url: `/uploads/${folder}/${safeFileName}`,
    storage: "local",
  };
}

/**
 * Stores a validated media buffer in Cloudflare R2 when configured,
 * or falls back to /public/uploads in local development.
 */
export async function storeMediaBuffer(
  folder: UploadFolder,
  fileName: string,
  buffer: Buffer,
  contentType = "image/webp"
): Promise<StorageUploadResult> {
  const r2Config = getR2Config();
  if (r2Config) {
    return uploadToR2(
      `${folder}/${path.basename(fileName)}`,
      buffer,
      contentType,
      r2Config
    );
  }

  if (process.env.NODE_ENV === "production" || process.env.VERCEL === "1") {
    throw new Error(
      "إعدادات التخزين السحابي (S3/R2) غير مكتملة في بيئة الإنتاج. يرجى التواصل مع مدير النظام."
    );
  }

  return uploadToLocalPublic(folder, fileName, buffer);
}

/**
 * Backward-compatible alias for storing WebP media buffers.
 */
export async function storeWebpMedia(
  folder: UploadFolder,
  fileName: string,
  buffer: Buffer
): Promise<StorageUploadResult> {
  return storeMediaBuffer(folder, fileName, buffer, "image/webp");
}
