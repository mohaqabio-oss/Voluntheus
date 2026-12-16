"use server";

import { headers } from "next/headers";
import { TeamRole } from "@prisma/client";
import { z } from "zod";
import {
  isAuthGuardError,
  requireSession,
  requireTeamPermission,
} from "@/lib/auth-guards";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";
import { dispatchTelegramAlert } from "@/lib/telegram";

const idSchema = z.string().trim().min(1, "المعرف مطلوب.");

const toggleApplicationsSchema = z.object({
  teamId: idSchema,
  isOpen: z.boolean(),
});

const addQuestionSchema = z.object({
  teamId: idSchema,
  question: z
    .string()
    .trim()
    .min(3, "يرجى كتابة نص السؤال (3 أحرف على الأقل).")
    .max(500, "نص السؤال طويل جداً."),
  isRequired: z.boolean().default(true),
});

const deleteQuestionSchema = z.object({
  teamId: idSchema,
  questionId: idSchema,
});

const reviewApplicationSchema = z.object({
  applicationId: idSchema,
  status: z.enum(["APPROVED", "REJECTED"]),
  departmentId: z.string().trim().min(1).optional(),
});

const submitApplicationSchema = z.object({
  teamSlug: z.string().trim().min(1, "معرف الفريق مطلوب."),
  name: z
    .string()
    .trim()
    .min(2, "يرجى إدخال الاسم الكامل.")
    .max(120),
  age: z.coerce.number().int().min(12, "يرجى إدخال عمر صالح.").max(100, "يرجى إدخال عمر صالح."),
  studyStage: z.string().trim().min(2, "يرجى تحديد المرحلة الدراسية أو المهنية.").max(150),
  specialty: z.string().trim().max(150).optional(),
  reason: z.string().trim().min(5, "يرجى توضيح سبب الرغبة في الانضمام.").max(3000),
  customAnswers: z.record(z.string(), z.string()).optional(),
});

function formatActionError(error: unknown, fallback: string): string {
  if (isAuthGuardError(error)) return error.message;
  return fallback;
}

export async function getTeamApplicationSettings(teamId: string) {
  try {
    const adminCtx = await requireTeamPermission("canManageMembers", teamId);

    const team = await prisma.team.findUnique({
      where: { id: adminCtx.teamId },
      select: {
        id: true,
        name: true,
        slug: true,
        isOpenForApplications: true,
      },
    });

    if (!team) {
      return { success: false, error: "الفريق غير موجود." };
    }

    const questions = await prisma.teamCustomQuestion.findMany({
      where: { teamId: adminCtx.teamId },
      orderBy: { createdAt: "asc" },
    });

    return {
      success: true,
      data: {
        isOpen: team.isOpenForApplications,
        questions,
      },
    };
  } catch (err: any) {
    console.error("[getTeamApplicationSettings Error]", err);
    return { success: false, error: formatActionError(err, "فشل جلب إعدادات الانضمام.") };
  }
}

export async function toggleTeamApplications(teamId: string, isOpen: boolean) {
  try {
    const parsed = toggleApplicationsSchema.safeParse({ teamId, isOpen });
    if (!parsed.success) {
      return { success: false, error: "بيانات التحديث غير صالحة." };
    }

    const adminCtx = await requireTeamPermission(
      "canManageMembers",
      parsed.data.teamId
    );

    const updated = await prisma.team.update({
      where: { id: adminCtx.teamId },
      data: { isOpenForApplications: parsed.data.isOpen },
      select: { id: true, isOpenForApplications: true },
    });

    return {
      success: true,
      data: updated,
      message: parsed.data.isOpen
        ? "تم فتح باب استقبال طلبات الانضمام بنجاح."
        : "تم إغلاق باب استقبال الطلبات.",
    };
  } catch (err: any) {
    console.error("[toggleTeamApplications Error]", err);
    return { success: false, error: formatActionError(err, "فشل تعديل حالة استقبال الطلبات.") };
  }
}

export async function addTeamCustomQuestion(
  teamId: string,
  question: string,
  isRequired: boolean = true
) {
  try {
    const parsed = addQuestionSchema.safeParse({ teamId, question, isRequired });
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "يرجى كتابة نص السؤال.",
      };
    }

    const adminCtx = await requireTeamPermission(
      "canManageMembers",
      parsed.data.teamId
    );

    const newQuestion = await prisma.teamCustomQuestion.create({
      data: {
        teamId: adminCtx.teamId,
        question: parsed.data.question,
        isRequired: parsed.data.isRequired,
      },
    });

    return { success: true, data: newQuestion };
  } catch (err: any) {
    console.error("[addTeamCustomQuestion Error]", err);
    return { success: false, error: formatActionError(err, "فشل إضافة السؤال المخصص.") };
  }
}

export async function deleteTeamCustomQuestion(teamId: string, questionId: string) {
  try {
    const parsed = deleteQuestionSchema.safeParse({ teamId, questionId });
    if (!parsed.success) {
      return { success: false, error: "معرف السؤال غير صالح." };
    }

    const adminCtx = await requireTeamPermission(
      "canManageMembers",
      parsed.data.teamId
    );

    await prisma.teamCustomQuestion.deleteMany({
      where: {
        id: parsed.data.questionId,
        teamId: adminCtx.teamId,
      },
    });

    return { success: true, message: "تم حذف السؤال بنجاح." };
  } catch (err: any) {
    console.error("[deleteTeamCustomQuestion Error]", err);
    return { success: false, error: formatActionError(err, "فشل حذف السؤال.") };
  }
}

export async function getTeamApplications(teamId: string, status?: string) {
  try {
    const adminCtx = await requireTeamPermission("canManageMembers", teamId);

    const whereClause: any = { teamId: adminCtx.teamId };
    if (status && status !== "ALL") {
      whereClause.status = status;
    }

    const applications = await prisma.teamApplication.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
            portfolioSlug: true,
            totalVerifiedHours: true,
            xp: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return { success: true, data: applications };
  } catch (err: any) {
    console.error("[getTeamApplications Error]", err);
    return { success: false, error: formatActionError(err, "فشل جلب طلبات الانضمام.") };
  }
}

export async function reviewTeamApplication(
  applicationId: string,
  status: "APPROVED" | "REJECTED",
  departmentId?: string
) {
  try {
    const parsed = reviewApplicationSchema.safeParse({
      applicationId,
      status,
      departmentId: departmentId || undefined,
    });

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات مراجعة الطلب غير صالحة.",
      };
    }

    const app = await prisma.teamApplication.findUnique({
      where: { id: parsed.data.applicationId },
      include: {
        team: true,
        user: true,
      },
    });

    if (!app) {
      return { success: false, error: "طلب الانضمام غير موجود." };
    }

    const adminCtx = await requireTeamPermission("canManageMembers", app.teamId);

    if (parsed.data.departmentId) {
      const dept = await prisma.teamDepartment.findFirst({
        where: { id: parsed.data.departmentId, teamId: adminCtx.teamId },
        select: { id: true },
      });
      if (!dept) {
        return { success: false, error: "القسم المحدد لا يتبع هذا الفريق." };
      }
    }

    const updatedApp = await prisma.$transaction(async (tx) => {
      const appRecord = await tx.teamApplication.update({
        where: { id: app.id },
        data: { status: parsed.data.status },
      });

      if (parsed.data.status === "APPROVED") {
        const existingMember = await tx.teamMember.findUnique({
          where: {
            teamId_userId: {
              teamId: app.teamId,
              userId: app.userId,
            },
          },
        });

        if (!existingMember) {
          let targetDeptId = parsed.data.departmentId;
          if (!targetDeptId) {
            const firstDept = await tx.teamDepartment.findFirst({
              where: { teamId: app.teamId },
            });
            targetDeptId = firstDept?.id;
          }

          await tx.teamMember.create({
            data: {
              teamId: app.teamId,
              userId: app.userId,
              role: TeamRole.VOLUNTEER,
              customTitle: app.specialty || "عضو فريق",
              departmentId: targetDeptId,
            },
          });
        }
      }

      return appRecord;
    });

    if (parsed.data.status === "APPROVED" && app.user.telegramChatId) {
      dispatchTelegramAlert({
        userId: app.userId,
        eventType: "VOLUNTEER_ACCEPTED",
        payload: { teamName: app.team.name },
      }).catch(() => {});
    }

    return {
      success: true,
      data: updatedApp,
      message:
        parsed.data.status === "APPROVED"
          ? "تم قبول الطلب وإضافة العضو للفريق بنجاح."
          : "تم رفض الطلب.",
    };
  } catch (err: any) {
    console.error("[reviewTeamApplication Error]", err);
    return { success: false, error: formatActionError(err, "فشل تحديث حالة الطلب.") };
  }
}

export async function getPublicTeamApplyData(teamSlug: string) {
  try {
    const parsedSlug = z.string().trim().min(1).safeParse(teamSlug);
    if (!parsedSlug.success) {
      return { success: false, error: "معرف الفريق غير صالح." };
    }

    const team = await prisma.team.findUnique({
      where: { slug: parsedSlug.data },
      select: {
        id: true,
        name: true,
        slug: true,
        logoUrl: true,
        description: true,
        isOpenForApplications: true,
        teamType: true,
        website: true,
      },
    });

    if (!team) {
      return { success: false, error: "الفريق غير موجود." };
    }

    const questions = await prisma.teamCustomQuestion.findMany({
      where: { teamId: team.id },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        question: true,
        isRequired: true,
      },
    });

    return {
      success: true,
      data: {
        team,
        questions,
      },
    };
  } catch (err: any) {
    console.error("[getPublicTeamApplyData Error]", err);
    return { success: false, error: "فشل تحميل بيانات التقديم." };
  }
}

export async function submitTeamApplication(input: {
  teamSlug: string;
  name: string;
  age: number;
  studyStage: string;
  specialty?: string;
  reason: string;
  customAnswers?: Record<string, string>;
}) {
  try {
    const auth = await requireSession();

    const hdrs = await headers();
    const clientIp = getClientIdentifier(hdrs);
    const rate = checkRateLimit(`apply:${auth.userId}:${clientIp}`, {
      limit: 10,
      windowMs: 60 * 60 * 1000,
    });
    if (!rate.allowed) {
      return {
        success: false,
        error: "تم تجاوز عدد طلبات التقديم المسموح بها. يرجى المحاولة لاحقاً.",
      };
    }

    const parsed = submitApplicationSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "يرجى تعبئة جميع الحقول المطلوبة بشكل صحيح.",
      };
    }

    const team = await prisma.team.findUnique({
      where: { slug: parsed.data.teamSlug },
      select: { id: true, name: true, isOpenForApplications: true },
    });

    if (!team) {
      return { success: false, error: "الفريق المحدد غير موجود." };
    }

    if (!team.isOpenForApplications) {
      return { success: false, error: "باب الانضمام لهذا الفريق مغلق حالياً." };
    }

    const existingMember = await prisma.teamMember.findUnique({
      where: {
        teamId_userId: {
          teamId: team.id,
          userId: auth.userId,
        },
      },
    });

    if (existingMember) {
      return { success: false, error: "أنت عضو بالفعل في هذا الفريق." };
    }

    const existingApplication = await prisma.teamApplication.findFirst({
      where: {
        teamId: team.id,
        userId: auth.userId,
        status: "PENDING",
      },
    });

    if (existingApplication) {
      return {
        success: false,
        error: "لديك طلب انضمام قيد المراجعة بالفعل لهذا الفريق.",
      };
    }

    const application = await prisma.teamApplication.create({
      data: {
        teamId: team.id,
        userId: auth.userId,
        name: parsed.data.name,
        age: parsed.data.age,
        studyStage: parsed.data.studyStage,
        specialty: parsed.data.specialty || null,
        reason: parsed.data.reason,
        customAnswers: parsed.data.customAnswers || {},
        status: "PENDING",
      },
    });

    const admins = await prisma.teamMember.findMany({
      where: {
        teamId: team.id,
        role: { in: [TeamRole.TEAM_OWNER, TeamRole.TEAM_ADMIN] },
        user: { telegramChatId: { not: null } },
      },
      include: { user: { select: { telegramChatId: true } } },
    });

    for (const admin of admins) {
      if (admin.user.telegramChatId) {
        dispatchTelegramAlert({
          userId: admin.userId,
          eventType: "VOLUNTEER_JOIN_REQUEST",
          payload: {
            teamName: team.name,
            volunteerName: parsed.data.name,
            note: parsed.data.specialty || parsed.data.studyStage,
          },
        }).catch(() => {});
      }
    }

    return {
      success: true,
      data: application,
      message: "تم إرسال طلب انضمامك بنجاح وسيتم إشعارك فور مراجعته من قبل إدارة الفريق.",
    };
  } catch (err: any) {
    console.error("[submitTeamApplication Error]", err);
    return { success: false, error: formatActionError(err, "تعذر إرسال طلب الانضمام.") };
  }
}

export async function getMyApplications() {
  try {
    const auth = await requireSession();

    const applications = await prisma.teamApplication.findMany({
      where: { userId: auth.userId },
      include: {
        team: {
          select: {
            id: true,
            name: true,
            slug: true,
            logoUrl: true,
            isVerified: true,
            teamType: true,
            category: { select: { name: true, slug: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return { success: true, data: applications };
  } catch (error: any) {
    console.error("[getMyApplications Error]", error);
    return {
      success: false,
      error: formatActionError(error, "تعذر جلب طلبات الانضمام الخاصة بك."),
    };
  }
}
