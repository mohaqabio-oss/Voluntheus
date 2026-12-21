export type MediaUploadFolder = "avatars" | "logos" | "signatures" | "partners";

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2MB
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

/**
 * Uploads an image file to POST /api/upload (server-side validated & converted to WebP)
 * and returns a short CDN/R2 or local /uploads/* URL string.
 */
export async function uploadMediaFile(
  file: File,
  folder: MediaUploadFolder = "avatars"
): Promise<string> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error(
      "صيغة الصورة غير مدعومة. يرجى اختيار صورة بصيغة JPEG أو PNG أو WebP أو GIF."
    );
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("حجم الصورة يتجاوز الحد الأقصى المسموح (2 ميجابايت).");
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("folder", folder);

  const response = await fetch("/api/upload", {
    method: "POST",
    body: formData,
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok || !payload?.success || !payload?.url) {
    throw new Error(payload?.error || "تعذر رفع الصورة، يرجى المحاولة مجدداً.");
  }

  return payload.url as string;
}
