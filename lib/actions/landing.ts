"use server";

import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import { z } from "zod";
import { isAuthGuardError, requireMasterAdmin } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";

export interface FounderMember {
  name: string;
  role: string;
  bio: string;
  avatarUrl?: string | null;
}

export interface LandingSettingsData {
  id: string;
  heroTitle: string;
  heroSubtitle: string;
  aboutPlatformText: string;
  foundersJson: FounderMember[];
  customShortcutUrl: string;
  customShortcutText: string;
}

const DEFAULT_LANDING_SETTINGS: LandingSettingsData = {
  id: "default",
  heroTitle: "نسّق. وثّق. أبرِز الأثر.",
  heroSubtitle:
    "منصة تنفيذية لإدارة الفرق التطوعية والأكاديمية، توزيع المهام، وتوثيق ساعات الأثر المعتمد.",
  aboutPlatformText:
    "تجمع فولنثيوس بين توزيع المهام الاحترافي، ومراجعة واعتماد الساعات، وإصدار السجلات التطوعية الموثقة.",
  foundersJson: [],
  customShortcutUrl: "",
  customShortcutText: "",
};

const founderMemberSchema = z.object({
  name: z.string().trim().min(1, "اسم المؤسس مطلوب.").max(120),
  role: z.string().trim().min(1, "الدور مطلوب.").max(120),
  bio: z.string().trim().max(1000).default(""),
  avatarUrl: z.string().max(1_500_000).nullable().optional(),
});

const updateLandingSchema = z.object({
  heroTitle: z.string().trim().max(300).optional(),
  heroSubtitle: z.string().trim().max(2000).optional(),
  aboutPlatformText: z.string().trim().max(5000).optional(),
  foundersJson: z.array(founderMemberSchema).max(20).optional(),
  customShortcutUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .refine(
      (val) => !val || /^(\/|https?:\/\/)/i.test(val),
      "يجب أن يكون رابط الاختصار مساراً داخلياً أو رابطاً يبدأ بـ http:// أو https://"
    ),
  customShortcutText: z.string().trim().max(100).optional(),
});

const getCachedLandingPageRow = unstable_cache(
  async () => {
    return prisma.landingPageSettings.findUnique({
      where: { id: "default" },
    });
  },
  ["landing-page-settings"],
  { revalidate: 300, tags: ["landing-settings"] }
);

export async function getLandingPageSettings(): Promise<{
  success: boolean;
  data: LandingSettingsData;
}> {
  try {
    const settings = await getCachedLandingPageRow();

    if (!settings) {
      return { success: true, data: DEFAULT_LANDING_SETTINGS };
    }

    const founders = Array.isArray(settings.foundersJson)
      ? (settings.foundersJson as unknown as FounderMember[])
      : DEFAULT_LANDING_SETTINGS.foundersJson;

    return {
      success: true,
      data: {
        id: settings.id,
        heroTitle: settings.heroTitle || DEFAULT_LANDING_SETTINGS.heroTitle,
        heroSubtitle: settings.heroSubtitle || DEFAULT_LANDING_SETTINGS.heroSubtitle,
        aboutPlatformText:
          settings.aboutPlatformText || DEFAULT_LANDING_SETTINGS.aboutPlatformText,
        foundersJson: founders,
        customShortcutUrl:
          settings.customShortcutUrl || DEFAULT_LANDING_SETTINGS.customShortcutUrl,
        customShortcutText:
          settings.customShortcutText || DEFAULT_LANDING_SETTINGS.customShortcutText,
      },
    };
  } catch (error: any) {
    console.error("[getLandingPageSettings Error]", error);
    return { success: false, data: DEFAULT_LANDING_SETTINGS };
  }
}

export async function updateLandingPageSettings(input: {
  heroTitle?: string;
  heroSubtitle?: string;
  aboutPlatformText?: string;
  foundersJson?: FounderMember[];
  customShortcutUrl?: string;
  customShortcutText?: string;
}) {
  try {
    await requireMasterAdmin();

    const parsed = updateLandingSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات الصفحة الرئيسية غير صالحة.",
      };
    }

    const v = parsed.data;

    const updated = await prisma.landingPageSettings.upsert({
      where: { id: "default" },
      update: {
        heroTitle: v.heroTitle,
        heroSubtitle: v.heroSubtitle,
        aboutPlatformText: v.aboutPlatformText,
        foundersJson: v.foundersJson ? (v.foundersJson as any) : undefined,
        customShortcutUrl: v.customShortcutUrl,
        customShortcutText: v.customShortcutText,
      },
      create: {
        id: "default",
        heroTitle: v.heroTitle || DEFAULT_LANDING_SETTINGS.heroTitle,
        heroSubtitle: v.heroSubtitle || DEFAULT_LANDING_SETTINGS.heroSubtitle,
        aboutPlatformText: v.aboutPlatformText || DEFAULT_LANDING_SETTINGS.aboutPlatformText,
        foundersJson: (v.foundersJson || DEFAULT_LANDING_SETTINGS.foundersJson) as any,
        customShortcutUrl: v.customShortcutUrl || DEFAULT_LANDING_SETTINGS.customShortcutUrl,
        customShortcutText: v.customShortcutText || DEFAULT_LANDING_SETTINGS.customShortcutText,
      },
    });

    revalidateTag("landing-settings", { expire: 0 });
    revalidatePath("/");
    revalidatePath("/dashboard/admin/settings");

    return { success: true, data: updated };
  } catch (error: any) {
    console.error("[updateLandingPageSettings Error]", error);
    return {
      success: false,
      error: isAuthGuardError(error) ? error.message : "تعذر تحديث إعدادات الصفحة الرئيسية.",
    };
  }
}
