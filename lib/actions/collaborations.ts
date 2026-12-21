"use server";

import { z } from "zod";
import {
  AuthGuardError,
  isAuthGuardError,
  requireSession,
  requireTeamPermission,
} from "@/lib/auth-guards";
import { parseTeamPermissions } from "@/lib/team-permissions";
import { prisma } from "@/lib/prisma";
import { sendFormalTelegramMessageToTeamAdmins } from "@/lib/telegram";

export interface CreateCollaborationInput {
  senderTeamId: string;
  receiverTeamId: string;
  title: string;
  description: string;
  terms: string;
  collaborationType: "DURATION" | "PROJECTS";
  metricValue: number;
  notes?: string;
}

const idSchema = z.string().trim().min(1, "المعرف مطلوب.");

const createCollaborationSchema = z
  .object({
    senderTeamId: idSchema,
    receiverTeamId: idSchema,
    title: z
      .string()
      .trim()
      .min(3, "عنوان التعاون يجب أن يكون 3 أحرف على الأقل.")
      .max(200),
    description: z
      .string()
      .trim()
      .min(5, "يرجى كتابة وصف واضح للتعاون.")
      .max(5000),
    terms: z
      .string()
      .trim()
      .min(5, "يرجى توضيح بنود وشروط التعاون.")
      .max(5000),
    collaborationType: z.enum(["DURATION", "PROJECTS"]),
    metricValue: z.coerce.number().int().positive("القيمة يجب أن تكون أكبر من صفر.").max(1000),
    notes: z.string().trim().max(2000).optional(),
  })
  .refine((data) => data.senderTeamId !== data.receiverTeamId, {
    message: "لا يمكن إنشاء تعاون بين نفس الفريق.",
    path: ["receiverTeamId"],
  });

const addNegotiationSchema = z.object({
  collaborationId: idSchema,
  message: z
    .string()
    .trim()
    .min(2, "يرجى كتابة نص الملاحظة أو الاعتراض.")
    .max(3000),
  isObjection: z.boolean(),
});

const updateCollaborationStatusSchema = z.object({
  collaborationId: idSchema,
  status: z.enum(["ACTIVE", "REJECTED", "COMPLETED"]),
});

function formatActionError(error: unknown, fallback: string): string {
  if (isAuthGuardError(error)) return error.message;
  return fallback;
}

async function verifyCollaborationPartyAdmin(
  senderTeamId: string,
  receiverTeamId: string
): Promise<{
  userId: string;
  isMasterAdmin: boolean;
  isSenderAdmin: boolean;
  isReceiverAdmin: boolean;
}> {
  const auth = await requireSession();
  const dbUser = await prisma.user.findUnique({
    where: { id: auth.userId },
    select: { globalRole: true },
  });
  if (dbUser?.globalRole === "OFFICIAL_SUPERVISOR") {
    throw new AuthGuardError(
      "حسابات المشرفين الرسميين مخصصة للرقابة والقراءة فقط ولا يمكنها إدارة عقود التعاون.",
      "FORBIDDEN",
      403
    );
  }
  const isMasterAdmin = dbUser?.globalRole === "MASTER_ADMIN";

  const [senderMembership, receiverMembership] = await Promise.all([
    prisma.teamMember.findUnique({
      where: { teamId_userId: { teamId: senderTeamId, userId: auth.userId } },
      select: { role: true, permissions: true },
    }),
    prisma.teamMember.findUnique({
      where: { teamId_userId: { teamId: receiverTeamId, userId: auth.userId } },
      select: { role: true, permissions: true },
    }),
  ]);

  const isSenderAdmin =
    senderMembership?.role === "TEAM_OWNER" ||
    (senderMembership?.role === "TEAM_ADMIN" &&
      parseTeamPermissions(senderMembership.permissions)
        .canManageCollaborations === true);
  const isReceiverAdmin =
    receiverMembership?.role === "TEAM_OWNER" ||
    (receiverMembership?.role === "TEAM_ADMIN" &&
      parseTeamPermissions(receiverMembership.permissions)
        .canManageCollaborations === true);

  return {
    userId: auth.userId,
    isMasterAdmin,
    isSenderAdmin,
    isReceiverAdmin,
  };
}

export async function createCollaboration(input: CreateCollaborationInput) {
  try {
    const parsed = createCollaborationSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات طلب التعاون غير صالحة.",
      };
    }

    const adminCtx = await requireTeamPermission(
      "canManageCollaborations",
      parsed.data.senderTeamId
    );

    const receiverTeam = await prisma.team.findUnique({
      where: { id: parsed.data.receiverTeamId },
      select: { id: true },
    });
    if (!receiverTeam) {
      return { success: false, error: "الفريق المستهدف غير موجود." };
    }

    const collaboration = await prisma.collaboration.create({
      data: {
        senderTeamId: adminCtx.teamId,
        receiverTeamId: receiverTeam.id,
        title: parsed.data.title,
        description: parsed.data.description,
        terms: parsed.data.terms,
        collaborationType: parsed.data.collaborationType,
        metricValue: parsed.data.metricValue,
        notes: parsed.data.notes || null,
        status: "PENDING",
      },
    });

    const telegramMessage = `طلب تعاون مؤسسي جديد من ${adminCtx.team.name}: ${collaboration.title}. راجع لوحة القيادة.`;
    await sendFormalTelegramMessageToTeamAdmins(receiverTeam.id, telegramMessage);

    return { success: true, data: collaboration };
  } catch (error: any) {
    console.error("[createCollaboration Error]", error);
    return { success: false, error: formatActionError(error, "فشل في إنشاء طلب التعاون.") };
  }
}

export async function getCollaborations(teamId: string) {
  try {
    const adminCtx = await requireTeamPermission("canManageCollaborations", teamId);
    const verifiedTeamId = adminCtx.teamId;

    const [incoming, sent, archive] = await Promise.all([
      prisma.collaboration.findMany({
        where: {
          receiverTeamId: verifiedTeamId,
          status: { in: ["PENDING", "NEGOTIATING"] },
        },
        include: {
          senderTeam: {
            select: { id: true, name: true, slug: true, logoUrl: true, brandColor: true },
          },
          receiverTeam: {
            select: { id: true, name: true, slug: true, logoUrl: true, brandColor: true },
          },
          negotiations: {
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.collaboration.findMany({
        where: {
          senderTeamId: verifiedTeamId,
          status: { in: ["PENDING", "NEGOTIATING"] },
        },
        include: {
          senderTeam: {
            select: { id: true, name: true, slug: true, logoUrl: true, brandColor: true },
          },
          receiverTeam: {
            select: { id: true, name: true, slug: true, logoUrl: true, brandColor: true },
          },
          negotiations: {
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.collaboration.findMany({
        where: {
          OR: [{ senderTeamId: verifiedTeamId }, { receiverTeamId: verifiedTeamId }],
          status: { in: ["ACTIVE", "COMPLETED", "REJECTED"] },
        },
        include: {
          senderTeam: {
            select: { id: true, name: true, slug: true, logoUrl: true, brandColor: true },
          },
          receiverTeam: {
            select: { id: true, name: true, slug: true, logoUrl: true, brandColor: true },
          },
        },
        orderBy: { updatedAt: "desc" },
      }),
    ]);

    return {
      success: true,
      data: { incoming, sent, archive },
    };
  } catch (error: any) {
    console.error("[getCollaborations Error]", error);
    return { success: false, error: formatActionError(error, "فشل في جلب التعاونات.") };
  }
}

export async function getCollaborationById(id: string) {
  try {
    const parsedId = idSchema.safeParse(id);
    if (!parsedId.success) {
      return { success: false, error: "معرف العقد غير صالح." };
    }

    const collaboration = await prisma.collaboration.findUnique({
      where: { id: parsedId.data },
      include: {
        senderTeam: {
          select: {
            id: true,
            name: true,
            slug: true,
            logoUrl: true,
            signatureUrl: true,
            brandColor: true,
            website: true,
            description: true,
          },
        },
        receiverTeam: {
          select: {
            id: true,
            name: true,
            slug: true,
            logoUrl: true,
            signatureUrl: true,
            brandColor: true,
            website: true,
            description: true,
          },
        },
        negotiations: {
          include: {
            senderUser: {
              select: {
                id: true,
                name: true,
                avatarUrl: true,
                email: true,
              },
            },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!collaboration) {
      return { success: false, error: "عقد التعاون غير موجود." };
    }

    // Enforce party membership (only admins of either party or MASTER_ADMIN may view contract)
    const party = await verifyCollaborationPartyAdmin(
      collaboration.senderTeamId,
      collaboration.receiverTeamId
    );
    if (!party.isMasterAdmin && !party.isSenderAdmin && !party.isReceiverAdmin) {
      return { success: false, error: "غير مصرح لك بالاطلاع على تفاصيل هذا العقد." };
    }

    return { success: true, data: collaboration };
  } catch (error: any) {
    console.error("[getCollaborationById Error]", error);
    return { success: false, error: formatActionError(error, "فشل في جلب بيانات التعاون.") };
  }
}

export async function addCollaborationNegotiation(
  collaborationId: string,
  message: string,
  isObjection: boolean
) {
  try {
    const parsed = addNegotiationSchema.safeParse({
      collaborationId,
      message,
      isObjection,
    });

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات الملاحظة غير صالحة.",
      };
    }

    const collaboration = await prisma.collaboration.findUnique({
      where: { id: parsed.data.collaborationId },
      include: {
        senderTeam: { select: { id: true, name: true } },
        receiverTeam: { select: { id: true, name: true } },
      },
    });

    if (!collaboration) {
      return { success: false, error: "عقد التعاون غير موجود." };
    }

    if (collaboration.status === "ACTIVE" || collaboration.status === "COMPLETED") {
      return { success: false, error: "لا يمكن تعديل بنود عقد معتمد ومؤرشف." };
    }

    const party = await verifyCollaborationPartyAdmin(
      collaboration.senderTeamId,
      collaboration.receiverTeamId
    );
    if (!party.isMasterAdmin && !party.isSenderAdmin && !party.isReceiverAdmin) {
      return { success: false, error: "غير مصرح لك بالتفاوض على هذا العقد." };
    }

    const negotiation = await prisma.collaborationNegotiation.create({
      data: {
        collaborationId: collaboration.id,
        senderUserId: party.userId,
        message: parsed.data.message,
        isObjection: parsed.data.isObjection,
      },
      include: {
        senderUser: {
          select: { id: true, name: true, avatarUrl: true },
        },
      },
    });

    if (collaboration.status === "PENDING") {
      await prisma.collaboration.update({
        where: { id: collaboration.id },
        data: { status: "NEGOTIATING" },
      });
    }

    const counterpartyTeamId = party.isSenderAdmin
      ? collaboration.receiverTeamId
      : collaboration.senderTeamId;
    const telegramMessage = `تم تسجيل ملاحظة أو اعتراض على مسودة التعاون ${collaboration.title}. يرجى المراجعة.`;
    await sendFormalTelegramMessageToTeamAdmins(counterpartyTeamId, telegramMessage);

    return { success: true, data: negotiation };
  } catch (error: any) {
    console.error("[addCollaborationNegotiation Error]", error);
    return { success: false, error: formatActionError(error, "فشل في تسجيل الملاحظة.") };
  }
}

export async function updateCollaborationStatus(
  collaborationId: string,
  status: "ACTIVE" | "REJECTED" | "COMPLETED"
) {
  try {
    const parsed = updateCollaborationStatusSchema.safeParse({
      collaborationId,
      status,
    });

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات تحديث حالة العقد غير صالحة.",
      };
    }

    const collaboration = await prisma.collaboration.findUnique({
      where: { id: parsed.data.collaborationId },
      include: {
        senderTeam: { select: { id: true, name: true } },
        receiverTeam: { select: { id: true, name: true } },
      },
    });

    if (!collaboration) {
      return { success: false, error: "عقد التعاون غير موجود." };
    }

    // Strictly verify caller is TEAM_ADMIN of one of the contracting teams (or MASTER_ADMIN)
    const party = await verifyCollaborationPartyAdmin(
      collaboration.senderTeamId,
      collaboration.receiverTeamId
    );
    if (!party.isMasterAdmin && !party.isSenderAdmin && !party.isReceiverAdmin) {
      return { success: false, error: "غير مصرح لك بتغيير حالة هذا العقد." };
    }

    if (collaboration.status === "REJECTED" || collaboration.status === "COMPLETED") {
      return { success: false, error: "لا يمكن تعديل حالة عقد مرفوض أو مكتمل مسبقاً." };
    }

    if (parsed.data.status === "ACTIVE") {
      if (collaboration.status !== "PENDING" && collaboration.status !== "NEGOTIATING") {
        return { success: false, error: "لا يمكن تفعيل هذا العقد من حالته الحالية." };
      }
      if (!party.isMasterAdmin && !party.isReceiverAdmin) {
        return {
          success: false,
          error: "فقط إدارة الفريق المستقبِل يمكنها قبول وتفعيل عقد التعاون.",
        };
      }
    } else if (parsed.data.status === "REJECTED") {
      if (collaboration.status !== "PENDING" && collaboration.status !== "NEGOTIATING") {
        return { success: false, error: "لا يمكن إلغاء أو رفض عقد تم تفعيله مسبقاً." };
      }
    } else if (parsed.data.status === "COMPLETED") {
      if (collaboration.status !== "ACTIVE") {
        return { success: false, error: "لا يمكن إنهاء العقد إلا إذا كان في حالة نشطة." };
      }
    }

    const updateLock = await prisma.collaboration.updateMany({
      where: { id: collaboration.id, status: collaboration.status },
      data: { status: parsed.data.status },
    });

    if (updateLock.count === 0) {
      return {
        success: false,
        error: "تم تحديث حالة العقد مسبقاً. يرجى تحديث الصفحة والمحاولة مرة أخرى.",
      };
    }

    const updated = await prisma.collaboration.findUnique({
      where: { id: collaboration.id },
    });

    if (parsed.data.status === "ACTIVE") {
      const msgForSender = `تم توقيع عقد التعاون رسمياً مع ${collaboration.receiverTeam.name}. تمت أرشفة العقد.`;
      const msgForReceiver = `تم توقيع عقد التعاون رسمياً مع ${collaboration.senderTeam.name}. تمت أرشفة العقد.`;

      await Promise.all([
        sendFormalTelegramMessageToTeamAdmins(collaboration.senderTeamId, msgForSender),
        sendFormalTelegramMessageToTeamAdmins(collaboration.receiverTeamId, msgForReceiver),
      ]);
    }

    return { success: true, data: updated };
  } catch (error: any) {
    console.error("[updateCollaborationStatus Error]", error);
    return { success: false, error: formatActionError(error, "فشل في تحديث حالة العقد.") };
  }
}
