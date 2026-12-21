import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isAuthGuardError, requireSession } from "@/lib/auth-guards";
import { checkRateLimit } from "@/lib/rate-limit";
import { storeMediaBuffer, type UploadFolder } from "@/lib/storage";

export const runtime = "nodejs";

const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2MB
const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

const folderSchema = z
  .enum(["avatars", "logos", "signatures", "partners"])
  .default("avatars");

const FOLDER_MAX_DIMENSIONS: Record<UploadFolder, number> = {
  avatars: 512,
  logos: 640,
  signatures: 800,
  partners: 640,
};

/**
 * Pure-JS magic byte verification so image safety holds even when native `sharp`
 * is unavailable on shared hosting environments.
 */
function hasValidImageSignature(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;

  switch (mimeType) {
    case "image/jpeg":
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case "image/png":
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
      );
    case "image/gif": {
      const header = buffer.subarray(0, 6).toString("ascii");
      return header === "GIF87a" || header === "GIF89a";
    }
    case "image/webp": {
      const riff = buffer.subarray(0, 4).toString("ascii");
      const webp = buffer.subarray(8, 12).toString("ascii");
      return riff === "RIFF" && webp === "WEBP";
    }
    default:
      return false;
  }
}

/**
 * Attempts to convert and compress the validated image to WebP via dynamic `sharp` import.
 * If native `sharp` fails to load on Hostinger shared hosting, falls back cleanly
 * to the validated original image buffer without crashing the server.
 */
async function convertToWebpOrFallback(
  inputBuffer: Buffer,
  originalMimeType: string,
  maxDimension: number
): Promise<{
  buffer: Buffer;
  contentType: string;
  extension: string;
  optimized: boolean;
}> {
  const fallbackExt = ALLOWED_MIME_TO_EXT[originalMimeType] || "bin";

  let sharpFactory: any = null;
  try {
    const sharpModule = await import("sharp");
    sharpFactory = sharpModule.default ?? sharpModule;
  } catch (loadErr) {
    console.warn(
      "[POST /api/upload] Native sharp module unavailable; falling back to validated original upload:",
      loadErr instanceof Error ? loadErr.message : String(loadErr)
    );
    return {
      buffer: inputBuffer,
      contentType: originalMimeType,
      extension: fallbackExt,
      optimized: false,
    };
  }

  try {
    const webpBuffer: Buffer = await sharpFactory(inputBuffer, { failOn: "error" })
      .rotate()
      .resize({
        width: maxDimension,
        height: maxDimension,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 82, effort: 4 })
      .toBuffer();

    return {
      buffer: webpBuffer,
      contentType: "image/webp",
      extension: "webp",
      optimized: true,
    };
  } catch (processErr) {
    console.warn(
      "[POST /api/upload] sharp processing failed; falling back to validated original upload:",
      processErr instanceof Error ? processErr.message : String(processErr)
    );
    return {
      buffer: inputBuffer,
      contentType: originalMimeType,
      extension: fallbackExt,
      optimized: false,
    };
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireSession();

    const rate = checkRateLimit(`upload:${auth.userId}`, {
      limit: 30,
      windowMs: 15 * 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: "تجاوزت الحد المسموح لرفع الصور مؤقتاً. يرجى المحاولة بعد دقائق.",
        },
        { status: 429 }
      );
    }

    const formData = await request.formData();
    const rawFile = formData.get("file");
    const rawFolder = formData.get("folder")?.toString() || "avatars";

    const parsedFolder = folderSchema.safeParse(rawFolder);
    if (!parsedFolder.success) {
      return NextResponse.json(
        { success: false, error: "مجلد حفظ الصورة غير صالح." },
        { status: 400 }
      );
    }

    if (!(rawFile instanceof File)) {
      return NextResponse.json(
        { success: false, error: "يرجى إرفاق ملف صورة صالح للرفع." },
        { status: 400 }
      );
    }

    if (rawFile.size <= 0) {
      return NextResponse.json(
        { success: false, error: "ملف الصورة فارغ." },
        { status: 400 }
      );
    }

    if (rawFile.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        {
          success: false,
          error: "حجم الصورة يتجاوز الحد الأقصى المسموح (2 ميجابايت).",
        },
        { status: 413 }
      );
    }

    if (!Object.prototype.hasOwnProperty.call(ALLOWED_MIME_TO_EXT, rawFile.type)) {
      return NextResponse.json(
        {
          success: false,
          error: "صيغة الصورة غير مدعومة. الصيغ المسموحة: JPEG و PNG و WebP و GIF.",
        },
        { status: 415 }
      );
    }

    const inputBuffer = Buffer.from(await rawFile.arrayBuffer());
    if (!hasValidImageSignature(inputBuffer, rawFile.type)) {
      return NextResponse.json(
        {
          success: false,
          error: "محتوى الملف لا يطابق صيغة الصورة المحددة. يرجى اختيار صورة صالحة.",
        },
        { status: 400 }
      );
    }

    const folder = parsedFolder.data;
    const maxDimension = FOLDER_MAX_DIMENSIONS[folder];

    const prepared = await convertToWebpOrFallback(
      inputBuffer,
      rawFile.type,
      maxDimension
    );

    const safeUserPrefix = auth.userId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 16);
    const fileName = `${safeUserPrefix}-${crypto.randomUUID()}.${prepared.extension}`;

    const stored = await storeMediaBuffer(
      folder,
      fileName,
      prepared.buffer,
      prepared.contentType
    );

    return NextResponse.json({
      success: true,
      url: stored.url,
      storage: stored.storage,
      optimized: prepared.optimized,
      size: prepared.buffer.byteLength,
    });
  } catch (error: any) {
    if (isAuthGuardError(error)) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("[POST /api/upload Error]", error);
    return NextResponse.json(
      { success: false, error: "حدث خطأ غير متوقع أثناء رفع الصورة." },
      { status: 500 }
    );
  }
}
