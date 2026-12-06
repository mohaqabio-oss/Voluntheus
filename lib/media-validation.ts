import { z } from "zod";

const SAFE_MEDIA_URL_REGEX = /^(https?:\/\/[^\s]+|\/uploads\/[a-zA-Z0-9/_-]+\.[a-zA-Z0-9]+)$/;

/**
 * Validates short external CDN / R2 or local /uploads/* media URLs.
 * Explicitly rejects inline Base64 data URIs so binary blobs never enter MySQL.
 */
export const mediaUrlSchema = z
  .string()
  .trim()
  .max(512, "رابط الصورة طويل جداً (الحد الأقصى 512 حرفاً).")
  .refine(
    (val) => !val || !val.toLowerCase().startsWith("data:"),
    "يُمنع حفظ الصور بصيغة Base64 داخل قاعدة البيانات. يرجى استخدام خدمة رفع الصور."
  )
  .refine(
    (val) => !val || SAFE_MEDIA_URL_REGEX.test(val),
    "رابط الصورة غير صالح. يجب أن يبدأ بـ https:// أو /uploads/."
  )
  .transform((val) => (val ? val : null));
