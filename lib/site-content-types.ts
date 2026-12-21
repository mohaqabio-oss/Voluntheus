export type PartnerCategoryKey =
  | "SPONSOR"
  | "SUPPORTER"
  | "PARTNER"
  | "COLLABORATION";

export const PARTNER_CATEGORY_LABELS_AR: Record<PartnerCategoryKey, string> = {
  SPONSOR: "راعٍ رسمي",
  SUPPORTER: "جهة داعمة",
  PARTNER: "شريك استراتيجي",
  COLLABORATION: "شراكة وتعاون",
};

export const PARTNER_CATEGORY_STYLES: Record<PartnerCategoryKey, string> = {
  SPONSOR: "bg-amber-50 text-amber-800 border border-amber-200",
  SUPPORTER: "bg-sky-50 text-sky-700 border border-sky-200",
  PARTNER: "bg-[#F0FDFA] text-[#0F766E] border border-[#CCFBF1]",
  COLLABORATION: "bg-slate-100 text-[#475569] border border-[#E2E8F0]",
};

export interface PlatformPartnerItem {
  id: string;
  name: string;
  category: PartnerCategoryKey;
  logoUrl: string | null;
  websiteUrl: string | null;
  description: string | null;
  displayOrder: number;
  isVisible: boolean;
}

export interface SiteFooterSocialLink {
  platform: string;
  label: string;
  url: string;
}

export interface SiteFooterQuickLink {
  label: string;
  href: string;
}

export interface SiteFooterContent {
  brandName: string;
  tagline: string;
  copyrightText: string;
  contactEmail: string;
  officialAddress: string;
  socialLinks: SiteFooterSocialLink[];
  quickLinks: SiteFooterQuickLink[];
}

export interface SitePillarItem {
  title: string;
  description: string;
}

export interface SiteAboutContent {
  heroTitle: string;
  heroSubtitle: string;
  missionTitle: string;
  missionText: string;
  visionTitle: string;
  visionText: string;
  storyTitle: string;
  storyText: string;
  pillars: SitePillarItem[];
  ctaTitle: string;
  ctaSubtitle: string;
  ctaButtonText: string;
  ctaButtonHref: string;
}

export interface SiteLandingContent {
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  aboutBadge: string;
  aboutHeading: string;
  aboutText: string;
  pillars: SitePillarItem[];
  ctaTitle: string;
  ctaSubtitle: string;
  ctaPrimaryText: string;
  ctaSecondaryText: string;
}

export interface FullSiteContent {
  footer: SiteFooterContent;
  about: SiteAboutContent;
  landing: SiteLandingContent;
}

export const SOCIAL_PLATFORM_LABELS_AR: Record<string, string> = {
  telegram: "تليجرام",
  instagram: "إنستغرام",
  linkedin: "لينكدإن",
  x: "إكس (تويتر)",
  youtube: "يوتيوب",
  facebook: "فيسبوك",
  website: "موقع إلكتروني",
};

export const DEFAULT_SITE_CONTENT: FullSiteContent = {
  footer: {
    brandName: "فولنثيوس",
    tagline: "المنصة المعتمدة لتوثيق ساعات الأثر وإدارة الفرق التطوعية والعلمية والأكاديمية.",
    copyrightText: "© {year} منصة فولنثيوس. جميع الحقوق وسجلات الأثر موثقة رقمياً.",
    contactEmail: "support@voluntheus.org",
    officialAddress: "مبادرة رقمية بإدارة فريق بروميثيوس التطوعي والعلمي",
    socialLinks: [
      {
        platform: "telegram",
        label: "@VoluntheusBot",
        url: "https://t.me/VoluntheusBot",
      },
    ],
    quickLinks: [
      { label: "استكشاف الفرق والمنظمات", href: "/explore/teams" },
      { label: "لوحة الشرف والتميز", href: "/dashboard/hall-of-fame" },
      { label: "المقترحات والشكاوى", href: "/feedback" },
      { label: "عن المنصة", href: "/about" },
      { label: "الشروط والأحكام", href: "/terms" },
      { label: "سياسة الخصوصية", href: "/privacy" },
    ],
  },
  about: {
    heroTitle: "أثر موثّق يصنع فرقاً حقيقياً",
    heroSubtitle:
      "تحوّل منصة فولنثيوس العمل التطوعي والبحثي من مجرّد ادعاءات غير موثّقة إلى سجلات رقمية معتمدة ومراجعة من قادة الفرق والجهات الراعية.",
    missionTitle: "رسالتنا",
    missionText:
      "تمكين الفرق التطوعية والعلمية والأكاديمية من تنظيم مهامها، توزيع العبء بعدالة، وتوثيق كل ساعة عمل ومخرج فعلي بشفافية ومصداقية عالية تخدم المتطوع والجهة الراعية.",
    visionTitle: "رؤيتنا",
    visionText:
      "أن تكون فولنثيوس المرجع الرقمي الأول في المنطقة لتوثيق الأثر المجتمعي والعلمي، وجسراً موثوقاً يربط المبادرات الشبابية بالمؤسسات الرسمية والجهات الداعمة.",
    storyTitle: "عن المنصة وفريق بروميثيوس",
    storyText:
      "وُلدت منصة فولنثيوس من تجربة ميدانية واقعية داخل فريق بروميثيوس، حيث لمسنا الحاجة الماسة إلى منظومة عربية هادئة ومتكاملة تنهي فوضى الجداول المتفرقة، وتحفظ حقوق المتطوعين، وتمنح الجهات الرقابية تقارير شهرية رسمية جاهزة للطباعة والتدقيق.",
    pillars: [
      {
        title: "سجلات وجوازات أثر موثّقة",
        description:
          "تُعتمد الساعات والمخرجات وتُضاف إلى الجواز العام للعضو فقط بعد مراجعة وموافقة المسؤول المخوّل.",
      },
      {
        title: "آلية تحكيم عادلة للساعات",
        description:
          "يتيح النظام للمتطوع الاعتراض الموثّق على الساعات المقدرة مع أدلة وملاحظات واضحة للوصول إلى تسوية عادلة.",
      },
      {
        title: "مساحات عمل معزولة للفرق",
        description:
          "يدير كل فريق مبادراته وأقسامه وصلاحياته بخصوصية كاملة مع تقارير رقابية موحدة للجهات الراعية.",
      },
    ],
    ctaTitle: "هل أنت مستعد لتوثيق أثرك المجتمعي والعلمي؟",
    ctaSubtitle:
      "انضم إلى الفرق الفاعلة أو أنشئ مساحة فريقك اليوم وابدأ بتوثيق ساعاتك ومشاريعك رسمياً.",
    ctaButtonText: "ابدأ الآن مجاناً",
    ctaButtonHref: "/register",
  },
  landing: {
    heroBadge: "منظومة توثيق الأثر والخدمة المجتمعية",
    heroTitle: "مع فولنثيوس",
    heroSubtitle: "نظّم، طوّر، ووثّق كل ساعة أثر ومشروع باحترافية وموثوقية عالية.",
    aboutBadge: "محرك الثقة والمساءلة",
    aboutHeading: "لماذا تعتمد الفرق والمتطوعون على فولنثيوس؟",
    aboutText:
      "تجمع فولنثيوس بين إدارة المهام الذكية، ومراجعة الإنجاز متعدد المستويات، وإصدار السجلات والشهادات الموثقة رقمياً في بيئة عربية متكاملة.",
    pillars: [
      {
        title: "اعتماد متعدد المستويات",
        description:
          "يسلّم المتطوعون مخرجاتهم وروابطها وتقاريرها التفصيلية، ثم يراجع المشرفون ويعتمدون الساعات رسمياً قبل توثيقها.",
      },
      {
        title: "بروتوكول الاعتراض والتسوية",
        description:
          "يمكن للأعضاء رفع اعتراض موثق عند وجود فرق في الساعات الفعلية، ليُبتّ فيه بشفافية استناداً إلى سجل النقاش والأدلة.",
      },
      {
        title: "جوازات أثر قابلة للمشاركة",
        description:
          "يحصل كل متطوع وفريق على صفحة عامة أنيقة وقابلة للتحقق عبر رمز QR تعرض الإنجازات والساعات المعتمدة.",
      },
    ],
    ctaTitle: "هل أنت مستعد لتوثيق أثرك المجتمعي؟",
    ctaSubtitle:
      "سواء كنت تدير فريقاً تطوعياً أو بحثياً أو ترغب في بناء سجل مهني موثّق لخدمتك، فولنثيوس متاحة لك الآن.",
    ctaPrimaryText: "ابدأ الآن مجاناً",
    ctaSecondaryText: "تسجيل الدخول",
  },
};

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asString(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim().length > 0 ? value : fallback;
}

function asOptionalString(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

function mergePillars(raw: unknown, fallback: SitePillarItem[]): SitePillarItem[] {
  if (!Array.isArray(raw)) return fallback;
  const cleaned = raw
    .map((item) => {
      const rec = asRecord(item);
      const title = typeof rec.title === "string" ? rec.title.trim() : "";
      const description =
        typeof rec.description === "string" ? rec.description.trim() : "";
      if (!title && !description) return null;
      return { title, description };
    })
    .filter((item): item is SitePillarItem => Boolean(item));
  return cleaned.length > 0 ? cleaned : fallback;
}

export function mergeSiteContent(
  raw?: {
    footerJson?: unknown;
    aboutJson?: unknown;
    landingJson?: unknown;
  } | null
): FullSiteContent {
  const f = asRecord(raw?.footerJson);
  const a = asRecord(raw?.aboutJson);
  const l = asRecord(raw?.landingJson);

  const socialLinks: SiteFooterSocialLink[] = Array.isArray(f.socialLinks)
    ? f.socialLinks
        .map((item) => {
          const rec = asRecord(item);
          const url = typeof rec.url === "string" ? rec.url.trim() : "";
          const label = typeof rec.label === "string" ? rec.label.trim() : "";
          const platform =
            typeof rec.platform === "string" ? rec.platform.trim() : "website";
          if (!url || !label) return null;
          return { platform, label, url };
        })
        .filter((x): x is SiteFooterSocialLink => Boolean(x))
    : DEFAULT_SITE_CONTENT.footer.socialLinks;

  const quickLinks: SiteFooterQuickLink[] = Array.isArray(f.quickLinks)
    ? f.quickLinks
        .map((item) => {
          const rec = asRecord(item);
          const label = typeof rec.label === "string" ? rec.label.trim() : "";
          const href = typeof rec.href === "string" ? rec.href.trim() : "";
          if (!label || !href) return null;
          return { label, href };
        })
        .filter((x): x is SiteFooterQuickLink => Boolean(x))
    : DEFAULT_SITE_CONTENT.footer.quickLinks;

  return {
    footer: {
      brandName: asString(f.brandName, DEFAULT_SITE_CONTENT.footer.brandName),
      tagline: asOptionalString(f.tagline, DEFAULT_SITE_CONTENT.footer.tagline),
      copyrightText: asString(
        f.copyrightText,
        DEFAULT_SITE_CONTENT.footer.copyrightText
      ),
      contactEmail: asOptionalString(
        f.contactEmail,
        DEFAULT_SITE_CONTENT.footer.contactEmail
      ),
      officialAddress: asOptionalString(
        f.officialAddress,
        DEFAULT_SITE_CONTENT.footer.officialAddress
      ),
      socialLinks,
      quickLinks,
    },
    about: {
      heroTitle: asString(a.heroTitle, DEFAULT_SITE_CONTENT.about.heroTitle),
      heroSubtitle: asOptionalString(
        a.heroSubtitle,
        DEFAULT_SITE_CONTENT.about.heroSubtitle
      ),
      missionTitle: asString(
        a.missionTitle,
        DEFAULT_SITE_CONTENT.about.missionTitle
      ),
      missionText: asOptionalString(
        a.missionText,
        DEFAULT_SITE_CONTENT.about.missionText
      ),
      visionTitle: asString(
        a.visionTitle,
        DEFAULT_SITE_CONTENT.about.visionTitle
      ),
      visionText: asOptionalString(
        a.visionText,
        DEFAULT_SITE_CONTENT.about.visionText
      ),
      storyTitle: asString(a.storyTitle, DEFAULT_SITE_CONTENT.about.storyTitle),
      storyText: asOptionalString(
        a.storyText,
        DEFAULT_SITE_CONTENT.about.storyText
      ),
      pillars: mergePillars(a.pillars, DEFAULT_SITE_CONTENT.about.pillars),
      ctaTitle: asString(a.ctaTitle, DEFAULT_SITE_CONTENT.about.ctaTitle),
      ctaSubtitle: asOptionalString(
        a.ctaSubtitle,
        DEFAULT_SITE_CONTENT.about.ctaSubtitle
      ),
      ctaButtonText: asString(
        a.ctaButtonText,
        DEFAULT_SITE_CONTENT.about.ctaButtonText
      ),
      ctaButtonHref: asString(
        a.ctaButtonHref,
        DEFAULT_SITE_CONTENT.about.ctaButtonHref
      ),
    },
    landing: {
      heroBadge: asString(
        l.heroBadge,
        DEFAULT_SITE_CONTENT.landing.heroBadge
      ),
      heroTitle: asString(
        l.heroTitle,
        DEFAULT_SITE_CONTENT.landing.heroTitle
      ),
      heroSubtitle: asOptionalString(
        l.heroSubtitle,
        DEFAULT_SITE_CONTENT.landing.heroSubtitle
      ),
      aboutBadge: asString(
        l.aboutBadge,
        DEFAULT_SITE_CONTENT.landing.aboutBadge
      ),
      aboutHeading: asString(
        l.aboutHeading,
        DEFAULT_SITE_CONTENT.landing.aboutHeading
      ),
      aboutText: asOptionalString(
        l.aboutText,
        DEFAULT_SITE_CONTENT.landing.aboutText
      ),
      pillars: mergePillars(l.pillars, DEFAULT_SITE_CONTENT.landing.pillars),
      ctaTitle: asString(l.ctaTitle, DEFAULT_SITE_CONTENT.landing.ctaTitle),
      ctaSubtitle: asOptionalString(
        l.ctaSubtitle,
        DEFAULT_SITE_CONTENT.landing.ctaSubtitle
      ),
      ctaPrimaryText: asString(
        l.ctaPrimaryText,
        DEFAULT_SITE_CONTENT.landing.ctaPrimaryText
      ),
      ctaSecondaryText: asString(
        l.ctaSecondaryText,
        DEFAULT_SITE_CONTENT.landing.ctaSecondaryText
      ),
    },
  };
}
