"use server";

import { headers } from "next/headers";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { isAuthGuardError, requireMasterAdmin } from "@/lib/auth-guards";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";

const submitFeedbackSchema = z.object({
  message: z
    .string()
    .trim()
    .min(5, "النص قصير جداً، يرجى كتابة تفاصيل أكثر (5 أحرف على الأقل).")
    .max(3000, "نص الملاحظة طويل جداً."),
  isAnonymous: z.boolean().default(false),
});

const feedbackIdSchema = z.string().trim().min(1, "معرف الرسالة مطلوب.");

export async function submitPlatformFeedback(input: {
  message: string;
  isAnonymous?: boolean;
}) {
  try {
    const hdrs = await headers();
    const clientIp = getClientIdentifier(hdrs);
    const rate = checkRateLimit(`feedback:submit:${clientIp}`, {
      limit: 5,
      windowMs: 60 * 60 * 1000,
    });
    if (!rate.allowed) {
      return {
        success: false,
        error: "تم تجاوز الحد المسموح لإرسال الملاحظات. يرجى المحاولة لاحقاً.",
      };
    }

    const parsed = submitFeedbackSchema.safeParse({
      message: input.message,
      isAnonymous: Boolean(input.isAnonymous),
    });

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "يرجى كتابة نص الملاحظة بشكل صحيح.",
      };
    }

    const session = await getServerSession(authOptions);
    const userId = !parsed.data.isAnonymous && session?.user?.id ? session.user.id : null;

    const feedback = await prisma.platformFeedback.create({
      data: {
        message: parsed.data.message,
        isAnonymous: parsed.data.isAnonymous,
        userId,
      },
    });

    return {
      success: true,
      data: feedback,
      message: "شكراً لمساهمتك! تم إرسال ملاحظاتك بنجاح إلى إدارة المنصة.",
    };
  } catch (err: any) {
    console.error("[submitPlatformFeedback Error]", err);
    return { success: false, error: "فشل إرسال الملاحظات." };
  }
}

export async function getPlatformFeedbacks() {
  try {
    await requireMasterAdmin();

    const feedbacks = await prisma.platformFeedback.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
            portfolioSlug: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return { success: true, data: feedbacks };
  } catch (err: any) {
    console.error("[getPlatformFeedbacks Error]", err);
    return {
      success: false,
      error: isAuthGuardError(err) ? err.message : "فشل جلب الرسائل والملاحظات.",
    };
  }
}

export async function deletePlatformFeedback(id: string) {
  try {
    await requireMasterAdmin();

    const parsedId = feedbackIdSchema.safeParse(id);
    if (!parsedId.success) {
      return { success: false, error: "معرف الرسالة غير صالح." };
    }

    await prisma.platformFeedback.delete({
      where: { id: parsedId.data },
    });

    return { success: true, message: "تم حذف الرسالة بنجاح." };
  } catch (err: any) {
    console.error("[deletePlatformFeedback Error]", err);
    return {
      success: false,
      error: isAuthGuardError(err) ? err.message : "فشل حذف الرسالة.",
    };
  }
}
