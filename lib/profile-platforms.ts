export const MAX_PROFILE_LINKS = 7;

export type ProfileLinkPlatform =
  | "website"
  | "github"
  | "linkedin"
  | "instagram"
  | "telegram"
  | "youtube"
  | "scholar"
  | "portfolio"
  | "other";

export type ProfileEntryTypeValue = "CERTIFICATE" | "COMPETITION" | "VOLUNTEERING";

export type ProfileShowcaseScope =
  | { kind: "USER" }
  | { kind: "TEAM"; teamId: string };

export interface ProfileEntryDTO {
  id: string;
  type: ProfileEntryTypeValue;
  title: string;
  organization: string;
  badgeOrRank: string | null;
  startDate: string | null;
  endDate: string | null;
  isCurrent: boolean;
  hours: number | null;
  credentialUrl: string | null;
  description: string | null;
  sortOrder: number;
  createdAt: string;
}

export interface ProfileLinkDTO {
  id: string;
  label: string;
  url: string;
  platform: string;
  sortOrder: number;
}

export interface ProfilePublicContactDTO {
  publicEmail: string | null;
  publicPhone: string | null;
  showPublicContact: boolean;
}

export const PLATFORM_LABELS_AR: Record<ProfileLinkPlatform, string> = {
  website: "الموقع الإلكتروني",
  github: "جيت هب",
  linkedin: "لينكدإن",
  instagram: "إنستغرام",
  telegram: "تيليجرام",
  youtube: "يوتيوب",
  scholar: "باحث علمي",
  portfolio: "معرض الأعمال",
  other: "رابط خارجي",
};

export function getPlatformLabelAr(platform: string): string {
  if (platform in PLATFORM_LABELS_AR) {
    return PLATFORM_LABELS_AR[platform as ProfileLinkPlatform];
  }
  return PLATFORM_LABELS_AR.other;
}

export function detectLinkPlatform(rawUrl: string): ProfileLinkPlatform {
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");

    if (host === "github.com" || host.endsWith(".github.io")) {
      return "github";
    }
    if (host === "linkedin.com" || host.endsWith(".linkedin.com")) {
      return "linkedin";
    }
    if (host === "instagram.com" || host.endsWith(".instagram.com")) {
      return "instagram";
    }
    if (
      host === "t.me" ||
      host === "telegram.me" ||
      host === "telegram.org" ||
      host.endsWith(".telegram.org")
    ) {
      return "telegram";
    }
    if (
      host === "youtube.com" ||
      host.endsWith(".youtube.com") ||
      host === "youtu.be"
    ) {
      return "youtube";
    }
    if (
      host.startsWith("scholar.google.") ||
      host === "orcid.org" ||
      host === "researchgate.net" ||
      host.endsWith(".researchgate.net")
    ) {
      return "scholar";
    }
    if (
      host === "behance.net" ||
      host === "dribbble.com" ||
      host.endsWith(".notion.site") ||
      host === "notion.site" ||
      host === "read.cv" ||
      host === "linktr.ee"
    ) {
      return "portfolio";
    }

    if (parsed.protocol === "https:") {
      return "website";
    }
    return "other";
  } catch {
    return "other";
  }
}

export interface EntryTypeMeta {
  type: ProfileEntryTypeValue;
  tabLabel: string;
  sectionTitle: string;
  addLabel: string;
  editLabel: string;
  emptyText: string;
  titleLabel: string;
  titlePlaceholder: string;
  organizationLabel: string;
  organizationPlaceholder: string;
  badgeLabel: string;
  badgePlaceholder: string;
  credentialLabel: string;
  credentialPlaceholder: string;
}

export const ENTRY_TYPE_META: Record<ProfileEntryTypeValue, EntryTypeMeta> = {
  CERTIFICATE: {
    type: "CERTIFICATE",
    tabLabel: "الشهادات",
    sectionTitle: "الشهادات الإضافية",
    addLabel: "إضافة شهادة",
    editLabel: "تعديل الشهادة",
    emptyText: "لم تتم إضافة شهادات خارجية بعد.",
    titleLabel: "اسم الشهادة *",
    titlePlaceholder: "مثال: شهادة إدارة المشاريع الاحترافية",
    organizationLabel: "الجهة المانحة *",
    organizationPlaceholder: "مثال: معهد إدارة المشاريع / جامعة الملك سعود",
    badgeLabel: "التقدير أو التخصص (اختياري)",
    badgePlaceholder: "مثال: امتياز / مسار القيادة",
    credentialLabel: "رابط التحقق من الشهادة (اختياري)",
    credentialPlaceholder: "https://credentials.example.org/...",
  },
  COMPETITION: {
    type: "COMPETITION",
    tabLabel: "المسابقات والجوائز",
    sectionTitle: "المسابقات والجوائز",
    addLabel: "إضافة مسابقة أو جائزة",
    editLabel: "تعديل المسابقة أو الجائزة",
    emptyText: "لم تتم إضافة مسابقات أو جوائز بعد.",
    titleLabel: "اسم المسابقة أو الجائزة *",
    titlePlaceholder: "مثال: هاكاثون الابتكار المجتمعي",
    organizationLabel: "الجهة المنظمة *",
    organizationPlaceholder: "مثال: وزارة الموارد البشرية / مؤسسة مسك",
    badgeLabel: "المركز أو التصنيف (اختياري)",
    badgePlaceholder: "مثال: المركز الأول / متأهل للنهائيات",
    credentialLabel: "رابط إثبات الجائزة أو الخبر (اختياري)",
    credentialPlaceholder: "https://example.org/award",
  },
  VOLUNTEERING: {
    type: "VOLUNTEERING",
    tabLabel: "التطوعات والخبرات",
    sectionTitle: "التطوعات والخبرات",
    addLabel: "إضافة تجربة تطوعية",
    editLabel: "تعديل التجربة التطوعية",
    emptyText: "لم تتم إضافة تجارب تطوعية أو خبرات خارجية بعد.",
    titleLabel: "الدور أو المسمى التطوعي *",
    titlePlaceholder: "مثال: منسق حملات إغاثية / باحث متطوع",
    organizationLabel: "الجهة أو المبادرة *",
    organizationPlaceholder: "مثال: جمعية العمل التطوعي",
    badgeLabel: "الصفة أو الدور (اختياري)",
    badgePlaceholder: "مثال: قائد فريق / منسق ميداني",
    credentialLabel: "رابط المبادرة أو خطاب التوثيق (اختياري)",
    credentialPlaceholder: "https://example.org/volunteer-proof",
  },
};
