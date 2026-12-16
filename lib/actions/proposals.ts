"use server";

import { z } from "zod";
import {
  isAuthGuardError,
  requireSession,
  requireTeamPermission,
} from "@/lib/auth-guards";
import { checkRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";
import { sendFormalTelegramMessageToTeamAdmins } from "@/lib/telegram";

export interface CreateProposalInput {
  receiverTeamId: string;
  title: string;
  description: string;
  externalContact: string;
}

const createProposalSchema = z.object({
  receiverTeamId: z.string().trim().min(1, "معرف الفريق المستهدف مطلوب."),
  title: z
    .string()
    .trim()
    .min(3, "عنوان المقترح يجب أن يكون 3 أحرف على الأقل.")
    .max(200),
  description: z
    .string()
    .trim()
    .min(10, "يرجى كتابة تفاصيل واضحة للمقترح (10 أحرف على الأقل).")
    .max(5000),
  externalContact: z
    .string()
    .trim()
    .min(3, "وسيلة التواصل الخارجي مطلوبة.")
    .max(200),
});

const updateProposalStatusSchema = z.object({
  proposalId: z.string().trim().min(1, "معرف المقترح مطلوب."),
  status: z.enum(["REVIEWED", "PENDING"]),
});

function formatActionError(error: unknown, fallback: string): string {
  if (isAuthGuardError(error)) return error.message;
  return fallback;
}

export async function createProposal(input: CreateProposalInput) {
  try {
    const auth = await requireSession();

    const rate = checkRateLimit(`proposal:create:${auth.userId}`, {
      limit: 10,
      windowMs: 60 * 60 * 1000,
    });
    if (!rate.allowed) {
      return {
        success: false,
        error: "تم تجاوز الحد المسموح لإرسال المقترحات. يرجى المحاولة لاحقاً.",
      };
    }

    const parsed = createProposalSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "جميع الحقول مطلوبة بما فيها وسيلة التواصل الخارجي.",
      };
    }

    const receiverTeam = await prisma.team.findUnique({
      where: { id: parsed.data.receiverTeamId },
      select: { id: true },
    });
    if (!receiverTeam) {
      return { success: false, error: "الفريق المستهدف غير موجود." };
    }

    const proposal = await prisma.memberProposal.create({
      data: {
        senderUserId: auth.userId,
        receiverTeamId: receiverTeam.id,
        title: parsed.data.title,
        description: parsed.data.description,
        externalContact: parsed.data.externalContact,
        status: "PENDING",
      },
    });

    const senderName = auth.user.name || "عضو متخصص";
    const telegramMessage = `مقترح جديد من ${senderName}: ${proposal.title}. وسيلة التواصل الخارجي: ${proposal.externalContact}.`;
    await sendFormalTelegramMessageToTeamAdmins(receiverTeam.id, telegramMessage);

    return { success: true, data: proposal };
  } catch (error: any) {
    console.error("[createProposal Error]", error);
    return { success: false, error: formatActionError(error, "فشل في إرسال المقترح.") };
  }
}

export async function getProposalsForTeam(teamId: string) {
  try {
    const adminCtx = await requireTeamPermission("canManageCollaborations", teamId);

    const proposals = await prisma.memberProposal.findMany({
      where: { receiverTeamId: adminCtx.teamId },
      include: {
        senderUser: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
            headline: true,
            portfolioSlug: true,
            totalVerifiedHours: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return { success: true, data: proposals };
  } catch (error: any) {
    console.error("[getProposalsForTeam Error]", error);
    return { success: false, error: formatActionError(error, "فشل في جلب المقترحات.") };
  }
}

export async function updateProposalStatus(proposalId: string, status: "REVIEWED" | "PENDING") {
  try {
    const parsed = updateProposalStatusSchema.safeParse({ proposalId, status });
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات تحديث المقترح غير صالحة.",
      };
    }

    const existing = await prisma.memberProposal.findUnique({
      where: { id: parsed.data.proposalId },
      select: { id: true, receiverTeamId: true },
    });

    if (!existing) {
      return { success: false, error: "المقترح غير موجود." };
    }

    // Verify caller has collaboration permission on the receiving team (fixes IDOR)
    await requireTeamPermission("canManageCollaborations", existing.receiverTeamId);

    const updated = await prisma.memberProposal.update({
      where: { id: existing.id },
      data: { status: parsed.data.status },
    });

    return { success: true, data: updated };
  } catch (error: any) {
    console.error("[updateProposalStatus Error]", error);
    return { success: false, error: formatActionError(error, "فشل في تحديث حالة المقترح.") };
  }
}
