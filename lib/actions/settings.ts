"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isAuthGuardError, requireMasterAdmin } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";

const DEFAULT_SETTINGS = {
  id: "default",
  platformName: "فولنثيوس",
  supportEmail: "support@voluntheus.org",
  termsOfUse:
    "# شروط الاستخدام\n\nمرحباً بك في منصة فولنثيوس. باستخدامك للمنصة فإنك توافق على دقة توثيق الساعات التطوعية والالتزام بالمعايير المهنية.",
  privacyPolicy:
    "# سياسة الخصوصية\n\nنحافظ على خصوصية بيانات المتطوعين والفرق، ولا تُعرض في الملفات العامة إلا الساعات والمخرجات المعتمدة للنشر.",
  aboutUs:
    "منصة فولنثيوس تربط المؤسسات والفرق بالمتطوعين لتوزيع المهام وتوثيق الأثر التطوعي والأكاديمي بشفافية.",
  announcementBanner: null as string | null,
  isRegistrationOpen: true,
};

const updateSettingsSchema = z.object({
  platformName: z.string().trim().min(2, "اسم المنصة قصير جداً.").max(120).optional(),
  supportEmail: z
    .string()
    .trim()
    .email("البريد الإلكتروني للدعم غير صالح.")
    .nullable()
    .optional()
    .or(z.literal("")),
  termsOfUse: z.string().max(50_000).nullable().optional(),
  privacyPolicy: z.string().max(50_000).nullable().optional(),
  aboutUs: z.string().max(50_000).nullable().optional(),
  announcementBanner: z.string().trim().max(500).nullable().optional(),
  isRegistrationOpen: z.boolean().optional(),
});

/**
 * Pure read: returns database settings or in-memory defaults without writing to DB.
 */
export async function getMasterAdminSettings() {
  try {
    const settings = await prisma.masterAdminSettings.findUnique({
      where: { id: "default" },
    });

    if (!settings) {
      return { success: true, data: DEFAULT_SETTINGS };
    }

    return { success: true, data: settings };
  } catch (error: any) {
    console.error("[getMasterAdminSettings Error]", error);
    return {
      success: false,
      data: DEFAULT_SETTINGS,
    };
  }
}

export async function updateMasterAdminSettings(data: {
  platformName?: string;
  supportEmail?: string | null;
  termsOfUse?: string | null;
  privacyPolicy?: string | null;
  aboutUs?: string | null;
  announcementBanner?: string | null;
  isRegistrationOpen?: boolean;
}) {
  try {
    await requireMasterAdmin();

    const parsed = updateSettingsSchema.safeParse(data);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات إعدادات المنصة غير صالحة.",
      };
    }

    const v = parsed.data;
    const normalizedSupportEmail = v.supportEmail === "" ? null : v.supportEmail;

    const updated = await prisma.masterAdminSettings.upsert({
      where: { id: "default" },
      update: {
        platformName: v.platformName,
        supportEmail: normalizedSupportEmail,
        termsOfUse: v.termsOfUse,
        privacyPolicy: v.privacyPolicy,
        aboutUs: v.aboutUs,
        announcementBanner: v.announcementBanner,
        isRegistrationOpen: v.isRegistrationOpen,
      },
      create: {
        id: "default",
        platformName: v.platformName || DEFAULT_SETTINGS.platformName,
        supportEmail: normalizedSupportEmail ?? DEFAULT_SETTINGS.supportEmail,
        termsOfUse: v.termsOfUse ?? DEFAULT_SETTINGS.termsOfUse,
        privacyPolicy: v.privacyPolicy ?? DEFAULT_SETTINGS.privacyPolicy,
        aboutUs: v.aboutUs ?? DEFAULT_SETTINGS.aboutUs,
        announcementBanner: v.announcementBanner ?? null,
        isRegistrationOpen: v.isRegistrationOpen ?? true,
      },
    });

    revalidatePath("/terms");
    revalidatePath("/privacy");
    revalidatePath("/about");
    revalidatePath("/dashboard/admin/settings");
    revalidatePath("/dashboard/admin/cms");

    return { success: true, data: updated };
  } catch (error: any) {
    console.error("[updateMasterAdminSettings Error]", error);
    return {
      success: false,
      error: isAuthGuardError(error) ? error.message : "تعذر تحديث إعدادات المنصة.",
    };
  }
}
