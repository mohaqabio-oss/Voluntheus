/**
 * Client-side HTML5 Canvas Image Compression Utility
 * Resizes images to max 800px width/height and compresses to WebP/JPEG (quality ~0.7),
 * ensuring payload size is strictly under 300KB before triggering Server Actions.
 */

export interface CompressionOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  maxSizeBytes?: number; // default: 300KB (307,200 bytes)
}

const DEFAULT_MAX_WIDTH = 800;
const DEFAULT_MAX_HEIGHT = 800;
const DEFAULT_QUALITY = 0.7;
const STRICT_MAX_SIZE_BYTES = 300 * 1024; // 307,200 bytes (300KB)

/**
 * Calculates base64 data URL size in bytes.
 */
function getBase64ByteSize(base64String: string): number {
  const base64Data = base64String.split(",")[1] || base64String;
  const padding = (base64Data.match(/=/g) || []).length;
  return Math.floor((base64Data.length * 3) / 4) - padding;
}

/**
 * Compresses an image file using an off-screen HTML5 Canvas.
 * Returns a Promise that resolves to a base64 Data URL string strictly under maxSizeBytes.
 */
export async function compressImage(
  file: File,
  options: CompressionOptions = {}
): Promise<string> {
  const maxWidth = options.maxWidth || DEFAULT_MAX_WIDTH;
  const maxHeight = options.maxHeight || DEFAULT_MAX_HEIGHT;
  let targetQuality = options.quality ?? DEFAULT_QUALITY;
  const maxSizeBytes = options.maxSizeBytes || STRICT_MAX_SIZE_BYTES;

  // Validate file type
  if (!file.type.startsWith("image/")) {
    throw new Error("الملف المحدد ليس صورة صالحة.");
  }

  // Create an HTMLImageElement
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("تعذر معالجة وقراءة ملف الصورة."));
    };

    img.src = objectUrl;
  });

  // Calculate scaled dimensions
  let currentWidth = image.naturalWidth || image.width;
  let currentHeight = image.naturalHeight || image.height;

  if (currentWidth > maxWidth || currentHeight > maxHeight) {
    const ratio = Math.min(maxWidth / currentWidth, maxHeight / currentHeight);
    currentWidth = Math.max(1, Math.round(currentWidth * ratio));
    currentHeight = Math.max(1, Math.round(currentHeight * ratio));
  }

  // Draw onto canvas
  const canvas = document.createElement("canvas");
  canvas.width = currentWidth;
  canvas.height = currentHeight;
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("تعذر إنشاء مساحة معالجة الصورة (Canvas).");
  }

  // Enable high-quality image smoothing
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, 0, 0, currentWidth, currentHeight);

  // Try WebP first; fallback to JPEG if format not supported
  const format = "image/webp";
  let dataUrl = canvas.toDataURL(format, targetQuality);

  // If WebP is not supported or failed, use JPEG
  if (!dataUrl.startsWith("data:image/webp")) {
    dataUrl = canvas.toDataURL("image/jpeg", targetQuality);
  }

  let byteSize = getBase64ByteSize(dataUrl);

  // Iterative size reduction if payload exceeds strict limit (300KB)
  let attempts = 0;
  while (byteSize > maxSizeBytes && attempts < 5) {
    attempts++;
    targetQuality = Math.max(0.2, targetQuality - 0.15);

    // If still too large after quality reduction, scale dimensions down further
    if (attempts >= 2) {
      currentWidth = Math.max(100, Math.round(currentWidth * 0.8));
      currentHeight = Math.max(100, Math.round(currentHeight * 0.8));
      canvas.width = currentWidth;
      canvas.height = currentHeight;
      ctx.drawImage(image, 0, 0, currentWidth, currentHeight);
    }

    dataUrl = canvas.toDataURL("image/webp", targetQuality);
    if (!dataUrl.startsWith("data:image/webp")) {
      dataUrl = canvas.toDataURL("image/jpeg", targetQuality);
    }
    byteSize = getBase64ByteSize(dataUrl);
  }

  if (byteSize > maxSizeBytes) {
    throw new Error("حجم الصورة بعد الضغط لا يزال يتجاوز الحد المسموح (300 كيلوبايت). يرجى اختيار صورة أصغر.");
  }

  return dataUrl;
}
