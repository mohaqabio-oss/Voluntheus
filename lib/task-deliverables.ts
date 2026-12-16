export const MAX_DELIVERABLE_LINKS = 5;
export const MAX_CHECKLIST_ITEMS = 12;

export type DeliverableCategory = "FINAL" | "SOURCE" | "REPORT" | "OTHER";

export interface TaskChecklistItem {
  id: string;
  label: string;
}

export interface DeliverableLinkItem {
  label: string;
  url: string;
  category: DeliverableCategory;
}

export const DELIVERABLE_CATEGORY_LABELS_AR: Record<DeliverableCategory, string> = {
  FINAL: "الملف النهائي",
  SOURCE: "ملفات المصدر",
  REPORT: "تقرير / مستند",
  OTHER: "مرفق آخر",
};

export const DELIVERABLE_CATEGORY_STYLES: Record<DeliverableCategory, string> = {
  FINAL: "bg-[#F0FDFA] text-[#0D9488] border border-[#CCFBF1]",
  SOURCE: "bg-indigo-50 text-indigo-700 border border-indigo-200",
  REPORT: "bg-amber-50 text-amber-800 border border-amber-200",
  OTHER: "bg-slate-100 text-[#475569] border border-[#E2E8F0]",
};

export const SUGGESTED_CHECKLIST_PRESETS: string[] = [
  "تم رفع الملفات في مجلد الفريق الرسمي",
  "صلاحية مشاركة الرابط مفتوحة للعرض",
  "تمت مراجعة الجودة وخلوّ المخرجات من الأخطاء",
  "تمت تسمية الملفات بصيغة واضحة ومنظمة",
];

export function isDeliverableCategory(val: unknown): val is DeliverableCategory {
  return (
    val === "FINAL" ||
    val === "SOURCE" ||
    val === "REPORT" ||
    val === "OTHER"
  );
}

export function getDeliverableCategoryLabelAr(category: string): string {
  return isDeliverableCategory(category)
    ? DELIVERABLE_CATEGORY_LABELS_AR[category]
    : DELIVERABLE_CATEGORY_LABELS_AR.OTHER;
}

export function getDeliverableCategoryStyle(category: string): string {
  return isDeliverableCategory(category)
    ? DELIVERABLE_CATEGORY_STYLES[category]
    : DELIVERABLE_CATEGORY_STYLES.OTHER;
}

export function parseChecklistItems(raw: unknown): TaskChecklistItem[] {
  let source = raw;
  if (typeof source === "string") {
    try {
      source = JSON.parse(source);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(source)) return [];

  const out: TaskChecklistItem[] = [];
  for (let i = 0; i < source.length && out.length < MAX_CHECKLIST_ITEMS; i++) {
    const item = source[i];
    if (item && typeof item === "object") {
      const rec = item as Record<string, unknown>;
      const label = typeof rec.label === "string" ? rec.label.trim() : "";
      if (label.length >= 2) {
        const id =
          typeof rec.id === "string" && rec.id.trim()
            ? rec.id.trim()
            : `chk-${i + 1}`;
        out.push({ id, label });
      }
    }
  }
  return out;
}

export function parseDeliverableLinks(
  raw: unknown,
  legacyLinks?: unknown
): DeliverableLinkItem[] {
  let source = raw;
  if (typeof source === "string") {
    try {
      source = JSON.parse(source);
    } catch {
      source = null;
    }
  }

  const out: DeliverableLinkItem[] = [];
  if (Array.isArray(source)) {
    for (let i = 0; i < source.length && out.length < MAX_DELIVERABLE_LINKS; i++) {
      const item = source[i];
      if (item && typeof item === "object") {
        const rec = item as Record<string, unknown>;
        const url = typeof rec.url === "string" ? rec.url.trim() : "";
        const label = typeof rec.label === "string" ? rec.label.trim() : "";
        const category = isDeliverableCategory(rec.category)
          ? rec.category
          : "OTHER";
        if (/^https?:\/\/.+/i.test(url)) {
          out.push({
            label: label || `مرفق #${out.length + 1}`,
            url,
            category,
          });
        }
      }
    }
  }

  if (out.length > 0) return out;

  // Fallback for legacy submissions that only recorded `links` strings
  let legacy = legacyLinks;
  if (typeof legacy === "string") {
    try {
      legacy = JSON.parse(legacy);
    } catch {
      legacy = legacy ? [legacy] : [];
    }
  }
  if (Array.isArray(legacy)) {
    for (let i = 0; i < legacy.length && out.length < MAX_DELIVERABLE_LINKS; i++) {
      const url = typeof legacy[i] === "string" ? legacy[i].trim() : "";
      if (/^https?:\/\/.+/i.test(url)) {
        out.push({
          label: `رابط العمل المسلّم #${out.length + 1}`,
          url,
          category: "FINAL",
        });
      }
    }
  }

  return out;
}

export function isGoogleDriveOrDocsUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    return (
      host === "drive.google.com" ||
      host === "docs.google.com" ||
      host === "sheets.google.com" ||
      host === "slides.google.com"
    );
  } catch {
    return /drive\.google\.com|docs\.google\.com|sheets\.google\.com|slides\.google\.com/i.test(
      trimmed
    );
  }
}
