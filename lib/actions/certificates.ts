"use server";

import crypto from "crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import {
  isAuthGuardError,
  requireSession,
  requireTeamAdmin,
} from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { getUserCacheTag } from "@/lib/server/public-cache";

const generateCertificateSchema = z.object({
  userId: z.string().trim().min(1, "معرف المستفيد مطلوب."),
  teamId: z.string().trim().min(1, "معرف الفريق مطلوب."),
  hoursEarned: z.coerce
    .number({ message: "يرجى إدخال عدد ساعات صالح." })
    .min(0, "لا يمكن أن تكون الساعات سالبة.")
    .max(10_000, "عدد الساعات يتجاوز الحد المسموح."),
  title: z.string().trim().min(2).max(200).optional(),
});

const verifyCodeSchema = z.string().trim().min(4, "رمز التحقق غير صالح.").max(64);

function generateVerifyCode(): string {
  const part1 = crypto.randomBytes(2).toString("hex").toUpperCase();
  const part2 = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `VLT-${part1}-${part2}`;
}

export async function generateCertificate(input: {
  userId: string;
  teamId: string;
  hoursEarned: number;
  title?: string;
}) {
  try {
    const parsed = generateCertificateSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات الشهادة غير صالحة.",
      };
    }

    const adminCtx = await requireTeamAdmin(parsed.data.teamId);

    // Ensure recipient is a member of the issuing team (unless MASTER_ADMIN)
    if (!adminCtx.isMasterAdmin) {
      const membership = await prisma.teamMember.findUnique({
        where: {
          teamId_userId: {
            teamId: adminCtx.teamId,
            userId: parsed.data.userId,
          },
        },
        select: { id: true },
      });

      if (!membership) {
        return { success: false, error: "المستفيد المحدد ليس عضواً في هذا الفريق." };
      }
    }

    let uniqueVerifyCode = generateVerifyCode();
    let existing = await prisma.certificate.findUnique({
      where: { uniqueVerifyCode },
    });
    while (existing) {
      uniqueVerifyCode = generateVerifyCode();
      existing = await prisma.certificate.findUnique({
        where: { uniqueVerifyCode },
      });
    }

    const certificate = await prisma.certificate.create({
      data: {
        userId: parsed.data.userId,
        teamId: adminCtx.teamId,
        hoursEarned: parsed.data.hoursEarned,
        title: parsed.data.title || "شهادة مساهمة تطوعية معتمدة",
        uniqueVerifyCode,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            portfolioSlug: true,
          },
        },
        team: {
          select: {
            id: true,
            name: true,
            slug: true,
            logoUrl: true,
            signatureUrl: true,
            brandColor: true,
          },
        },
      },
    });

    revalidatePath(`/verify/${uniqueVerifyCode}`);
    if (certificate.user?.portfolioSlug) {
      revalidateTag(getUserCacheTag(certificate.user.portfolioSlug), { expire: 0 });
      revalidatePath(`/p/${certificate.user.portfolioSlug}`);
    }

    return { success: true, data: certificate };
  } catch (error: any) {
    console.error("[generateCertificate Error]", error);
    return {
      success: false,
      error: isAuthGuardError(error) ? error.message : "تعذر إصدار الشهادة.",
    };
  }
}

export async function getCertificateByCode(code: string) {
  try {
    const parsedCode = verifyCodeSchema.safeParse(code);
    if (!parsedCode.success) {
      return { success: false, error: "رمز التحقق غير صالح." };
    }

    const cleanCode = parsedCode.data.toUpperCase();
    const certificate = await prisma.certificate.findUnique({
      where: { uniqueVerifyCode: cleanCode },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            portfolioSlug: true,
            totalVerifiedHours: true,
          },
        },
        team: {
          select: {
            id: true,
            name: true,
            slug: true,
            logoUrl: true,
            signatureUrl: true,
            brandColor: true,
            isVerified: true,
            teamType: true,
            website: true,
          },
        },
      },
    });

    if (!certificate) {
      return { success: false, error: "الشهادة غير موجودة." };
    }

    return { success: true, data: certificate };
  } catch (error: any) {
    console.error("[getCertificateByCode Error]", error);
    return { success: false, error: "تعذر التحقق من الشهادة." };
  }
}

/**
 * Fetches certificates strictly for the authenticated user (ignores client userId).
 */
export async function getUserCertificates(_userId?: string) {
  try {
    const auth = await requireSession();

    const certificates = await prisma.certificate.findMany({
      where: { userId: auth.userId },
      include: {
        team: {
          select: {
            id: true,
            name: true,
            slug: true,
            logoUrl: true,
            brandColor: true,
            isVerified: true,
          },
        },
      },
      orderBy: { issueDate: "desc" },
    });
    return { success: true, data: certificates };
  } catch (error: any) {
    console.error("[getUserCertificates Error]", error);
    return {
      success: false,
      error: isAuthGuardError(error) ? error.message : "تعذر جلب الشهادات.",
      data: [],
    };
  }
}
