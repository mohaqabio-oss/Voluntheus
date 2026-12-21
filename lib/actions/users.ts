"use server";

import { cookies } from "next/headers";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import {
  createGoogleLinkToken,
  GOOGLE_LINK_COOKIE_NAME,
  isGoogleOAuthConfigured,
} from "@/lib/auth";
import { isAuthGuardError, requireSession } from "@/lib/auth-guards";
import { mediaUrlSchema } from "@/lib/media-validation";
import { prisma } from "@/lib/prisma";
import { getUserCacheTag } from "@/lib/server/public-cache";
import { createTelegramLinkToken } from "@/lib/telegram-link";

const updateAvatarSchema = z.object({
  avatarUrl: mediaUrlSchema.nullable(),
});

const updateUserProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "الاسم يجب أن يحتوي على حرفين على الأقل.")
    .max(120)
    .optional(),
  email: z
    .string()
    .trim()
    .email("يرجى إدخال بريد إلكتروني صالح.")
    .max(200)
    .optional(),
  headline: z.string().trim().max(160).optional(),
  bio: z.string().trim().max(2000).optional(),
  avatarUrl: mediaUrlSchema.nullable().optional(),
});

const googleSyncPreferencesSchema = z.object({
  useGoogleAvatar: z.boolean(),
  showGoogleEmail: z.boolean(),
});

function revalidateUserSurfaces(portfolioSlug?: string | null) {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/settings");
  revalidatePath("/dashboard/me");
  revalidatePath("/dashboard/members");
  revalidatePath("/dashboard/team");
  if (portfolioSlug) {
    revalidatePath(`/p/${portfolioSlug}`);
    revalidateTag(getUserCacheTag(portfolioSlug), { expire: 0 });
  }
}

export async function getCurrentUserProfile() {
  try {
    const auth = await requireSession();

    const user = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: {
        id: true,
        name: true,
        email: true,
        passwordHash: true,
        avatarUrl: true,
        headline: true,
        bio: true,
        portfolioSlug: true,
        globalRole: true,
        xp: true,
        totalVerifiedHours: true,
        googleId: true,
        googleEmail: true,
        googleAvatarUrl: true,
        useGoogleAvatar: true,
        showGoogleEmail: true,
      },
    });

    if (!user) {
      return { success: false, error: "حساب المستخدم غير موجود." };
    }

    const { passwordHash, ...safeUser } = user;

    return {
      success: true,
      data: {
        ...safeUser,
        hasPassword: Boolean(passwordHash),
        isGoogleOAuthEnabled: isGoogleOAuthConfigured,
      },
    };
  } catch (error: any) {
    console.error("[getCurrentUserProfile Error]", error);
    return {
      success: false,
      error: isAuthGuardError(error)
        ? error.message
        : "تعذر جلب بيانات الملف الشخصي.",
    };
  }
}

/**
 * Updates avatar strictly for the authenticated session user.
 * Note: _userId is ignored to prevent IDOR.
 */
export async function updateUserAvatar(
  _userId: string,
  avatarUrl: string | null
) {
  try {
    const auth = await requireSession();

    const parsed = updateAvatarSchema.safeParse({ avatarUrl });
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "صورة الملف الشخصي غير صالحة.",
      };
    }

    const updated = await prisma.user.update({
      where: { id: auth.userId },
      data: {
        avatarUrl: parsed.data.avatarUrl || null,
      },
      select: {
        id: true,
        name: true,
        avatarUrl: true,
        portfolioSlug: true,
      },
    });

    revalidateUserSurfaces(updated.portfolioSlug);

    return { success: true, data: updated };
  } catch (error: any) {
    console.error("[updateUserAvatar Error]", error);
    return {
      success: false,
      error: isAuthGuardError(error)
        ? error.message
        : "تعذر تحديث الصورة الشخصية.",
    };
  }
}

/**
 * Updates profile details strictly for the authenticated session user.
 * Note: _userId is ignored to prevent IDOR.
 */
export async function updateUserProfile(
  _userId: string,
  data: {
    name?: string;
    email?: string;
    headline?: string;
    bio?: string;
    avatarUrl?: string | null;
  }
) {
  try {
    const auth = await requireSession();

    const parsed = updateUserProfileSchema.safeParse(data);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message || "بيانات الملف الشخصي غير صالحة.",
      };
    }

    const v = parsed.data;

    if (v.email) {
      const normalizedEmail = v.email.toLowerCase();
      const existingUserWithEmail = await prisma.user.findUnique({
        where: { email: normalizedEmail },
        select: { id: true },
      });
      if (existingUserWithEmail && existingUserWithEmail.id !== auth.userId) {
        return {
          success: false,
          error: "البريد الإلكتروني المدخل مستخدم بالفعل في حساب آخر.",
        };
      }
    }

    const updated = await prisma.user.update({
      where: { id: auth.userId },
      data: {
        ...(v.name ? { name: v.name } : {}),
        ...(v.email ? { email: v.email.toLowerCase() } : {}),
        headline: v.headline !== undefined ? v.headline || null : undefined,
        bio: v.bio !== undefined ? v.bio || null : undefined,
        ...(v.avatarUrl !== undefined ? { avatarUrl: v.avatarUrl } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        headline: true,
        bio: true,
        portfolioSlug: true,
      },
    });

    revalidateUserSurfaces(updated.portfolioSlug);

    return { success: true, data: updated };
  } catch (error: any) {
    console.error("[updateUserProfile Error]", error);
    return {
      success: false,
      error: isAuthGuardError(error)
        ? error.message
        : "تعذر حفظ بيانات الملف الشخصي.",
    };
  }
}

export const updatePersonalProfile = updateUserProfile;

/**
 * Sets a short-lived signed cookie allowing the authenticated user to safely link
 * their Google account in NextAuth's signIn callback.
 */
export async function prepareGoogleAccountLink() {
  try {
    const auth = await requireSession();

    if (!isGoogleOAuthConfigured) {
      return {
        success: false,
        error: "خدمة الربط مع Google غير مفعلة في إعدادات الخادم حالياً.",
      };
    }

    const cookieStore = await cookies();
    cookieStore.set(
      GOOGLE_LINK_COOKIE_NAME,
      createGoogleLinkToken(auth.userId),
      {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 300,
        path: "/",
      }
    );

    return { success: true };
  } catch (error: any) {
    console.error("[prepareGoogleAccountLink Error]", error);
    return {
      success: false,
      error: isAuthGuardError(error)
        ? error.message
        : "تعذر تجهيز عملية ربط حساب Google.",
    };
  }
}

/**
 * Toggles selective Google avatar/email sync preferences for a linked account.
 */
export async function updateGoogleSyncPreferences(input: {
  useGoogleAvatar: boolean;
  showGoogleEmail: boolean;
}) {
  try {
    const auth = await requireSession();

    const parsed = googleSyncPreferencesSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "خيارات مزامنة Google غير صالحة.",
      };
    }

    const currentUser = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: {
        id: true,
        googleId: true,
        googleAvatarUrl: true,
        avatarUrl: true,
        portfolioSlug: true,
      },
    });

    if (!currentUser || !currentUser.googleId) {
      return {
        success: false,
        error: "يرجى ربط حساب Google أولاً قبل تعديل خيارات المزامنة.",
      };
    }

    const nextAvatarUrl =
      parsed.data.useGoogleAvatar && currentUser.googleAvatarUrl
        ? currentUser.googleAvatarUrl
        : currentUser.avatarUrl;

    const updated = await prisma.user.update({
      where: { id: auth.userId },
      data: {
        useGoogleAvatar: parsed.data.useGoogleAvatar,
        showGoogleEmail: parsed.data.showGoogleEmail,
        ...(parsed.data.useGoogleAvatar && currentUser.googleAvatarUrl
          ? { avatarUrl: currentUser.googleAvatarUrl }
          : {}),
      },
      select: {
        avatarUrl: true,
        useGoogleAvatar: true,
        showGoogleEmail: true,
        portfolioSlug: true,
      },
    });

    revalidateUserSurfaces(updated.portfolioSlug);

    return {
      success: true,
      data: {
        avatarUrl: nextAvatarUrl ?? updated.avatarUrl,
        useGoogleAvatar: updated.useGoogleAvatar,
        showGoogleEmail: updated.showGoogleEmail,
      },
    };
  } catch (error: any) {
    console.error("[updateGoogleSyncPreferences Error]", error);
    return {
      success: false,
      error: isAuthGuardError(error)
        ? error.message
        : "تعذر تحديث إعدادات مزامنة Google.",
    };
  }
}

/**
 * Unlinks Google from an existing account that already has an email/password login.
 */
export async function unlinkGoogleAccount() {
  try {
    const auth = await requireSession();

    const currentUser = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: {
        id: true,
        passwordHash: true,
        portfolioSlug: true,
      },
    });

    if (!currentUser) {
      return { success: false, error: "الحساب غير موجود." };
    }

    if (!currentUser.passwordHash) {
      return {
        success: false,
        error: "لا يمكن فصل حساب Google لأن حسابك لا يحتوي على كلمة مرور بديلة.",
      };
    }

    await prisma.user.update({
      where: { id: auth.userId },
      data: {
        googleId: null,
        googleEmail: null,
        googleAvatarUrl: null,
        useGoogleAvatar: false,
        showGoogleEmail: false,
      },
    });

    revalidateUserSurfaces(currentUser.portfolioSlug);

    return { success: true };
  } catch (error: any) {
    console.error("[unlinkGoogleAccount Error]", error);
    return {
      success: false,
      error: isAuthGuardError(error)
        ? error.message
        : "تعذر فصل حساب Google.",
    };
  }
}

/**
 * Generates a short-lived (10-minute) HMAC-SHA256 signed Telegram deep link
 * so account binding cannot be hijacked using raw public user IDs.
 */
export async function generateTelegramConnectUrl(): Promise<{
  success: boolean;
  url?: string;
  error?: string;
}> {
  try {
    const auth = await requireSession();

    const dbUser = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: { id: true, globalRole: true },
    });

    if (!dbUser) {
      return { success: false, error: "حساب المستخدم غير موجود." };
    }

    if (dbUser.globalRole === "OFFICIAL_SUPERVISOR") {
      return {
        success: false,
        error: "حسابات المشرفين الرسميين مخصصة للرقابة والقراءة فقط.",
      };
    }

    const token = createTelegramLinkToken(dbUser.id);
    return {
      success: true,
      url: `https://t.me/VoluntheusBot?start=${token}`,
    };
  } catch (error: any) {
    console.error("[generateTelegramConnectUrl Error]", error);
    return {
      success: false,
      error: isAuthGuardError(error)
        ? error.message
        : "تعذر إنشاء رابط ربط تيليكرام الآمن.",
    };
  }
}
