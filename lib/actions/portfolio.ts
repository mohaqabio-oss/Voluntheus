"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { isAuthGuardError, requireSession } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import {
  getCachedPublicPortfolioBySlug,
  getUserCacheTag,
} from "@/lib/server/public-cache";

const updatePortfolioSchema = z.object({
  portfolioSlug: z
    .string()
    .trim()
    .min(2, "الرابط المختصر يجب أن يحتوي على حرفين على الأقل.")
    .max(80)
    .regex(/^[a-z0-9-]+$/i, "يسمح فقط بالأحرف الإنجليزية والأرقام والشرطات في الرابط المختصر.")
    .optional(),
  headline: z.string().trim().max(160).optional(),
  bio: z.string().trim().max(2000).optional(),
  skills: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
  isPortfolioPublic: z.boolean().optional(),
});

/**
 * Pure read: fetches a public portfolio profile without performing any database writes.
 */
export async function getPublicPortfolioBySlug(slug: string) {
  try {
    const cleanSlug = z.string().trim().min(1).safeParse(slug);
    if (!cleanSlug.success) {
      return { success: false, error: "رابط الملف غير صالح." };
    }

    const user = await getCachedPublicPortfolioBySlug(cleanSlug.data);
    if (!user) {
      return { success: false, error: "الملف الشخصي غير موجود أو مضبوط كملف خاص." };
    }

    return {
      success: true,
      data: user,
    };
  } catch (error: any) {
    console.error("[getPublicPortfolioBySlug Error]", error);
    return { success: false, error: "تعذر تحميل الملف التطوعي." };
  }
}

/**
 * Updates portfolio settings strictly for the authenticated session user.
 * Note: _userId is ignored to prevent IDOR.
 */
export async function updatePortfolioSettings(
  _userId: string,
  data: {
    portfolioSlug?: string;
    headline?: string;
    bio?: string;
    skills?: string[];
    isPortfolioPublic?: boolean;
  }
) {
  try {
    const auth = await requireSession();

    const parsed = updatePortfolioSchema.safeParse(data);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات إعدادات الملف غير صالحة.",
      };
    }

    const normalizedSlug = parsed.data.portfolioSlug?.toLowerCase();
    if (normalizedSlug) {
      const conflict = await prisma.user.findUnique({
        where: { portfolioSlug: normalizedSlug },
        select: { id: true },
      });
      if (conflict && conflict.id !== auth.userId) {
        return { success: false, error: "الرابط المختصر مستخدم بالفعل لحساب آخر." };
      }
    }

    const updated = await prisma.user.update({
      where: { id: auth.userId },
      data: {
        ...(normalizedSlug !== undefined ? { portfolioSlug: normalizedSlug } : {}),
        ...(parsed.data.headline !== undefined ? { headline: parsed.data.headline } : {}),
        ...(parsed.data.bio !== undefined ? { bio: parsed.data.bio } : {}),
        ...(parsed.data.skills !== undefined ? { skills: parsed.data.skills } : {}),
        ...(parsed.data.isPortfolioPublic !== undefined
          ? { isPortfolioPublic: parsed.data.isPortfolioPublic }
          : {}),
      },
      select: {
        id: true,
        portfolioSlug: true,
        headline: true,
        bio: true,
        skills: true,
        isPortfolioPublic: true,
      },
    });

    if (updated.portfolioSlug) {
      revalidatePath(`/p/${updated.portfolioSlug}`);
      revalidateTag(getUserCacheTag(updated.portfolioSlug), { expire: 0 });
    }
    revalidatePath("/dashboard/settings");
    return { success: true, data: updated };
  } catch (error: any) {
    console.error("[updatePortfolioSettings Error]", error);
    return {
      success: false,
      error: isAuthGuardError(error) ? error.message : "تعذر تحديث إعدادات الملف.",
    };
  }
}
