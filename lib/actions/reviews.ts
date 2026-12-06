"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { isAuthGuardError, requireTeamAdmin } from "@/lib/auth-guards";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";

const createReviewSchema = z.object({
  teamId: z.string().trim().min(1, "معرف الفريق مطلوب لتقديم التقييم."),
  rating: z.coerce.number().int().min(1, "التقييم بين 1 و 5.").max(5, "التقييم بين 1 و 5."),
  content: z
    .string()
    .trim()
    .min(10, "يرجى كتابة 10 أحرف على الأقل في التقييم.")
    .max(2000, "نص التقييم طويل جداً."),
  authorName: z.string().trim().max(120).optional(),
});

/**
 * Pure read: fetches published reviews with zero database write/seed side-effects.
 */
export async function getReviews() {
  try {
    const reviews = await prisma.review.findMany({
      include: {
        team: {
          select: {
            id: true,
            name: true,
            slug: true,
            logoUrl: true,
            isVerified: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return { success: true, data: reviews };
  } catch (error: any) {
    console.error("[getReviews Error]", error);
    return { success: false, error: "تعذر تحميل التقييمات." };
  }
}

/**
 * Creates a team review strictly by an authenticated TEAM_ADMIN of that team.
 * Note: input.userId is ignored; author identity comes strictly from the session.
 */
export async function createReview(input: {
  teamId: string;
  rating: number;
  content: string;
  userId?: string;
  authorName?: string;
}) {
  try {
    const parsed = createReviewSchema.safeParse({
      teamId: input.teamId,
      rating: input.rating,
      content: input.content,
      authorName: input.authorName,
    });

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات التقييم غير صالحة.",
      };
    }

    const adminCtx = await requireTeamAdmin(parsed.data.teamId);

    const hdrs = await headers();
    const clientIp = getClientIdentifier(hdrs);
    const rate = checkRateLimit(`review:create:${adminCtx.userId}:${clientIp}`, {
      limit: 5,
      windowMs: 60 * 60 * 1000,
    });
    if (!rate.allowed) {
      return {
        success: false,
        error: "تم تجاوز عدد التقييمات المسموح بإرسالها. يرجى المحاولة لاحقاً.",
      };
    }

    const review = await prisma.review.create({
      data: {
        teamId: adminCtx.teamId,
        rating: parsed.data.rating,
        content: parsed.data.content,
        userId: adminCtx.userId,
        authorName: parsed.data.authorName || adminCtx.user.name || null,
      },
      include: {
        team: {
          select: {
            id: true,
            name: true,
            slug: true,
            logoUrl: true,
            isVerified: true,
          },
        },
      },
    });

    revalidatePath("/reviews");
    revalidatePath("/features");

    return { success: true, data: review };
  } catch (error: any) {
    console.error("[createReview Error]", error);
    return {
      success: false,
      error: isAuthGuardError(error) ? error.message : "تعذر إرسال التقييم.",
    };
  }
}
