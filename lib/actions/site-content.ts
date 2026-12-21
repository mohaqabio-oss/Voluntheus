"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { isAuthGuardError, requireMasterAdmin } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { SITE_CONTENT_CACHE_TAG } from "@/lib/server/site-content-cache";
import {
  DEFAULT_SITE_CONTENT,
  mergeSiteContent,
  type FullSiteContent,
} from "@/lib/site-content-types";

const safeHttpsUrlSchema = z
  .string()
  .trim()
  .max(512)
  .refine(
    (val) => {
      try {
        const parsed = new URL(val);
        return parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "يجب أن يبدأ الرابط الخارجي بـ https://" }
  );

const safeInternalOrHttpsSchema = z
  .string()
  .trim()
  .max(512)
  .refine(
    (val) => {
      if (val.startsWith("/") && !val.startsWith("//")) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "يجب أن يكون الرابط مساراً داخلياً يبدأ بـ / أو رابطاً يبدأ بـ https://" }
  );

const pillarSchema = z.object({
  title: z.string().trim().min(1, "عنوان المحور مطلوب.").max(140),
  description: z.string().trim().max(600),
});

const socialLinkSchema = z.object({
  platform: z.enum([
    "telegram",
    "instagram",
    "linkedin",
    "x",
    "youtube",
    "facebook",
    "website",
  ]),
  label: z.string().trim().min(1, "اسم الرابط مطلوب.").max(80),
  url: safeHttpsUrlSchema,
});

const quickLinkSchema = z.object({
  label: z.string().trim().min(1, "عنوان الرابط مطلوب.").max(80),
  href: safeInternalOrHttpsSchema,
});

const footerSchema = z.object({
  brandName: z.string().trim().min(1).max(120),
  tagline: z.string().trim().max(400),
  copyrightText: z.string().trim().min(1).max(300),
  contactEmail: z
    .string()
    .trim()
    .max(180)
    .refine(
      (val) => !val || z.string().email().safeParse(val).success,
      "صيغة البريد الإلكتروني غير صالحة."
    ),
  officialAddress: z.string().trim().max(300),
  socialLinks: z.array(socialLinkSchema).max(12),
  quickLinks: z.array(quickLinkSchema).max(12),
});

const aboutSchema = z.object({
  heroTitle: z.string().trim().min(1).max(200),
  heroSubtitle: z.string().trim().max(1000),
  missionTitle: z.string().trim().min(1).max(120),
  missionText: z.string().trim().max(3000),
  visionTitle: z.string().trim().min(1).max(120),
  visionText: z.string().trim().max(3000),
  storyTitle: z.string().trim().min(1).max(160),
  storyText: z.string().trim().max(5000),
  pillars: z.array(pillarSchema).max(6),
  ctaTitle: z.string().trim().min(1).max(200),
  ctaSubtitle: z.string().trim().max(800),
  ctaButtonText: z.string().trim().min(1).max(80),
  ctaButtonHref: safeInternalOrHttpsSchema,
});

const landingSchema = z.object({
  heroBadge: z.string().trim().max(140),
  heroTitle: z.string().trim().min(1).max(160),
  heroSubtitle: z.string().trim().max(600),
  aboutBadge: z.string().trim().max(120),
  aboutHeading: z.string().trim().min(1).max(200),
  aboutText: z.string().trim().max(2000),
  pillars: z.array(pillarSchema).max(6),
  ctaTitle: z.string().trim().min(1).max(200),
  ctaSubtitle: z.string().trim().max(800),
  ctaPrimaryText: z.string().trim().min(1).max(80),
  ctaSecondaryText: z.string().trim().min(1).max(80),
});

const updateSiteContentSchema = z.object({
  footer: footerSchema.optional(),
  about: aboutSchema.optional(),
  landing: landingSchema.optional(),
});

export async function getAdminSiteContent(): Promise<{
  success: boolean;
  data: FullSiteContent;
  error?: string;
}> {
  try {
    await requireMasterAdmin();
    const row = await prisma.siteContent.findUnique({
      where: { id: "default" },
    });
    return { success: true, data: mergeSiteContent(row) };
  } catch (error) {
    console.error("[getAdminSiteContent Error]", error);
    return {
      success: false,
      data: DEFAULT_SITE_CONTENT,
      error: isAuthGuardError(error)
        ? error.message
        : "تعذر جلب محتوى الموقع.",
    };
  }
}

export async function updateSiteContent(
  input: Partial<FullSiteContent>
): Promise<{
  success: boolean;
  data?: FullSiteContent;
  error?: string;
}> {
  try {
    await requireMasterAdmin();

    const parsed = updateSiteContentSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات المحتوى غير صالحة.",
      };
    }

    const existing = await prisma.siteContent.findUnique({
      where: { id: "default" },
    });
    const current = mergeSiteContent(existing);

    const nextFooter = parsed.data.footer ?? current.footer;
    const nextAbout = parsed.data.about ?? current.about;
    const nextLanding = parsed.data.landing ?? current.landing;

    const saved = await prisma.siteContent.upsert({
      where: { id: "default" },
      update: {
        footerJson: nextFooter as unknown as Prisma.InputJsonValue,
        aboutJson: nextAbout as unknown as Prisma.InputJsonValue,
        landingJson: nextLanding as unknown as Prisma.InputJsonValue,
      },
      create: {
        id: "default",
        footerJson: nextFooter as unknown as Prisma.InputJsonValue,
        aboutJson: nextAbout as unknown as Prisma.InputJsonValue,
        landingJson: nextLanding as unknown as Prisma.InputJsonValue,
      },
    });

    revalidateTag(SITE_CONTENT_CACHE_TAG, { expire: 0 });
    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/about");
    revalidatePath("/terms");
    revalidatePath("/privacy");
    revalidatePath("/dashboard/admin/settings");

    return { success: true, data: mergeSiteContent(saved) };
  } catch (error) {
    console.error("[updateSiteContent Error]", error);
    return {
      success: false,
      error: isAuthGuardError(error)
        ? error.message
        : "تعذر حفظ محتوى الموقع.",
    };
  }
}
