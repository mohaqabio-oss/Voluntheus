"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import {
  TaskPriority,
  TaskStatus,
  SubmissionStatus,
  DisputeStatus,
  TeamRole,
} from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  getTeamCacheTag,
  getUserCacheTag,
} from "@/lib/server/public-cache";
import {
  isAuthGuardError,
  requireSession,
  requireTeamAdmin,
  requireTeamMember,
  requireTeamPermission,
} from "@/lib/auth-guards";
import { calculateTaskApprovalPoints } from "@/lib/team-permissions";
import { dispatchTelegramAlert, broadcastOpenShiftTask } from "@/lib/telegram";
import {
  MAX_CHECKLIST_ITEMS,
  MAX_DELIVERABLE_LINKS,
  parseChecklistItems,
  type DeliverableLinkItem,
  type TaskChecklistItem,
} from "@/lib/task-deliverables";
import { startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, format } from "date-fns";

const idSchema = z.string().trim().min(1, "المعرف مطلوب.");

const httpsOnlyUrlSchema = z
  .string()
  .trim()
  .min(1, "الرابط مطلوب.")
  .max(512, "الحد الأقصى للرابط 512 حرفاً.")
  .refine(
    (val) => {
      try {
        const parsed = new URL(val);
        return parsed.protocol === "https:" && Boolean(parsed.hostname);
      } catch {
        return false;
      }
    },
    { message: "يجب أن يبدأ الرابط الآمن بـ https:// فقط." }
  );

const checklistItemSchema = z.object({
  id: z.string().trim().min(1).max(64),
  label: z
    .string()
    .trim()
    .min(2, "نص بند التحقق قصير جداً.")
    .max(180, "الحد الأقصى لبند التحقق 180 حرفاً."),
});

const deliverableLinkSchema = z.object({
  label: z
    .string()
    .trim()
    .min(2, "يرجى إدخال عنوان للرابط.")
    .max(120, "الحد الأقصى لعنوان الرابط 120 حرفاً."),
  url: httpsOnlyUrlSchema,
  category: z.enum(["FINAL", "SOURCE", "REPORT", "OTHER"]),
});

const createTaskSchema = z.object({
  initiativeId: z.string().trim().min(1, "يرجى تحديد المبادرة التابعة لها المهمة."),
  departmentId: z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((v) => (v && v !== "null" && v !== "" ? v : null)),
  initiative: z.string().trim().max(200).nullable().optional(),
  title: z
    .string()
    .trim()
    .min(2, "يجب أن يحتوي عنوان المهمة على حرفين على الأقل.")
    .max(200, "عنوان المهمة طويل جداً."),
  description: z.string().trim().max(5000).default(""),
  estimatedHours: z.coerce
    .number({ message: "يرجى تحديد الساعات التقديرية برقم صالح." })
    .positive("يجب أن تكون الساعات التقديرية أكبر من صفر.")
    .max(500, "الساعات التقديرية تتجاوز الحد الأقصى المسموح."),
  priority: z.enum(TaskPriority).default(TaskPriority.MEDIUM),
  deadline: z
    .union([z.date(), z.string(), z.null()])
    .optional()
    .transform((val) => {
      if (!val || val === "null" || val === "undefined") return null;
      const d = val instanceof Date ? val : new Date(val);
      return Number.isNaN(d.getTime()) ? null : d;
    }),
  assignedToId: z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((v) => (v && v !== "null" && v !== "" ? v : null)),
  isWeeklyRoutine: z.boolean().default(false),
  dayOfWeek: z.coerce.number().int().min(0).max(6).nullable().optional(),
  isOpenShift: z.boolean().default(false),
  checklistItems: z
    .array(checklistItemSchema)
    .max(MAX_CHECKLIST_ITEMS, "الحد الأقصى لبنود قائمة التحقق هو 12 بنداً.")
    .optional()
    .default([]),
});

const updateTaskStatusSchema = z.object({
  taskId: idSchema,
  status: z.enum(TaskStatus),
});

const rejectTaskSchema = z.object({
  taskId: idSchema,
  rejectionReason: z
    .string()
    .trim()
    .min(3, "يرجى توضيح سبب الاعتذار عن المهمة (3 أحرف على الأقل).")
    .max(2000, "سبب الاعتذار طويل جداً."),
});

const submitTaskWorkSchema = z
  .object({
    taskId: idSchema,
    submissionText: z.string().trim().max(8000).optional(),
    structuredReport: z
      .string()
      .trim()
      .max(8000, "تقرير الإنجاز طويل جداً.")
      .optional(),
    submissionUrl: z
      .string()
      .trim()
      .max(512)
      .optional()
      .refine(
        (val) => {
          if (!val) return true;
          try {
            const parsed = new URL(val);
            return parsed.protocol === "https:" && Boolean(parsed.hostname);
          } catch {
            return false;
          }
        },
        "يرجى إدخال رابط سحابي آمن يبدأ بـ https://"
      ),
    deliverableLinks: z
      .array(deliverableLinkSchema)
      .max(MAX_DELIVERABLE_LINKS, "الحد الأقصى هو 5 روابط تسليم فقط.")
      .optional()
      .default([]),
    checklistConfirmed: z.boolean().optional().default(false),
    isHoursDisputed: z.boolean().default(false),
    actualHoursSpent: z.coerce.number().positive().max(500).optional(),
    disputeReason: z.string().trim().max(2000).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.isHoursDisputed) {
      if (!data.actualHoursSpent || data.actualHoursSpent <= 0) {
        ctx.addIssue({
          code: "custom",
          message: "يرجى تحديد الساعات الفعلية المستغرقة بدقة.",
          path: ["actualHoursSpent"],
        });
      }
      if (!data.disputeReason || !data.disputeReason.trim()) {
        ctx.addIssue({
          code: "custom",
          message: "يرجى تقديم سبب الاعتراض على الساعات المقدرة.",
          path: ["disputeReason"],
        });
      }
    }
  });

const approveTaskSchema = z.object({
  taskId: idSchema,
  submissionId: idSchema.optional(),
  approvedHours: z.coerce.number().positive().max(500).optional(),
  reviewerFeedback: z.string().trim().max(2000).optional(),
});

const requestTaskChangesSchema = z.object({
  taskId: idSchema,
  feedback: z
    .string()
    .trim()
    .min(2, "يرجى كتابة ملاحظات التعديل المطلوبة.")
    .max(2000, "الملاحظات طويلة جداً."),
});

const approveSubmissionSchema = z.object({
  submissionId: idSchema,
  approvedHours: z.coerce
    .number({ message: "يرجى إدخال عدد ساعات معتمد صالح." })
    .positive("يجب أن تكون الساعات المعتمدة أكبر من صفر.")
    .max(500, "عدد الساعات يتجاوز الحد المسموح."),
  reviewerFeedback: z.string().trim().max(2000).optional(),
});

const rejectSubmissionSchema = z.object({
  submissionId: idSchema,
  rejectionReason: z
    .string()
    .trim()
    .min(3, "يرجى توضيح سبب رفض التسليم ليتمكن المتطوع من التعديل.")
    .max(2000, "سبب الرفض طويل جداً."),
});

const resolveDisputeSchema = z.object({
  submissionId: idSchema,
  resolution: z.enum(["RESOLVED_APPROVED", "RESOLVED_REJECTED"]),
  approvedHours: z.coerce.number().min(0).max(500),
  resolutionNotes: z
    .string()
    .trim()
    .min(3, "يرجى كتابة ملاحظات قرار التسوية.")
    .max(2000, "ملاحظات التسوية طويلة جداً."),
});

function formatActionError(error: unknown, fallback: string): string {
  if (isAuthGuardError(error)) return error.message;
  return fallback;
}

function teamScopeWhere(teamId: string) {
  return {
    OR: [{ teamId }, { parentInitiative: { teamId } }],
  };
}

export async function getTasks(filters?: {
  teamId?: string;
  initiativeId?: string;
  departmentId?: string;
  assignedToId?: string;
  status?: TaskStatus;
  take?: number;
  skip?: number;
}) {
  try {
    const teamCtx = await requireTeamMember(filters?.teamId);

    const where: any = {
      ...teamScopeWhere(teamCtx.teamId),
    };

    if (filters?.initiativeId) {
      where.initiativeId = filters.initiativeId;
    }

    if (filters?.departmentId) {
      where.departmentId = filters.departmentId;
    }

    if (!teamCtx.isTeamAdmin) {
      where.assignedToId = teamCtx.userId;
    } else if (filters?.assignedToId) {
      where.assignedToId = filters.assignedToId;
    }

    if (filters?.status) {
      where.status = filters.status;
    }

    const tasks = await prisma.task.findMany({
      where,
      take: Math.min(Math.max(filters?.take ?? 20, 1), 100),
      skip: Math.max(filters?.skip ?? 0, 0),
      select: {
        id: true,
        teamId: true,
        initiativeId: true,
        departmentId: true,
        initiative: true,
        title: true,
        description: true,
        estimatedHours: true,
        actualHoursSpent: true,
        priority: true,
        status: true,
        deadline: true,
        assignedToId: true,
        createdById: true,
        isWeeklyRoutine: true,
        dayOfWeek: true,
        isOpenShift: true,
        checklistItems: true,
        submissionText: true,
        submissionUrl: true,
        createdAt: true,
        updatedAt: true,
        department: {
          select: { id: true, name: true },
        },
        parentInitiative: {
          select: {
            id: true,
            title: true,
            team: {
              select: { id: true, name: true, driveFolderUrl: true },
            },
          },
        },
        assignedTo: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
        createdBy: {
          select: { id: true, name: true, email: true },
        },
        submissions: {
          select: {
            id: true,
            status: true,
            submittedHours: true,
            approvedHours: true,
            disputeStatus: true,
          },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
        _count: {
          select: { comments: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return { success: true, data: tasks };
  } catch (error: any) {
    console.error("[getTasks Error]", error);
    return { success: false, error: formatActionError(error, "تعذر جلب قائمة المهام.") };
  }
}

export async function getTaskDetails(taskId: string) {
  try {
    const parsedId = idSchema.safeParse(taskId);
    if (!parsedId.success) {
      return { success: false, error: "معرف المهمة غير صالح." };
    }

    const task = await prisma.task.findUnique({
      where: { id: parsedId.data },
      include: {
        department: {
          select: { id: true, name: true },
        },
        parentInitiative: {
          include: {
            team: {
              select: { id: true, name: true, slug: true, driveFolderUrl: true },
            },
          },
        },
        assignedTo: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
        createdBy: {
          select: { id: true, name: true, email: true },
        },
        submissions: {
          include: {
            volunteer: {
              select: { id: true, name: true, email: true, avatarUrl: true },
            },
            reviewedBy: {
              select: { id: true, name: true, email: true },
            },
          },
          orderBy: { createdAt: "desc" },
        },
        comments: {
          where: { parentId: null },
          include: {
            author: {
              select: { id: true, name: true, email: true, avatarUrl: true, globalRole: true },
            },
            replies: {
              include: {
                author: {
                  select: { id: true, name: true, email: true, avatarUrl: true, globalRole: true },
                },
              },
              orderBy: { createdAt: "asc" },
            },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!task) {
      return { success: false, error: "المهمة غير موجودة." };
    }

    const owningTeamId = task.teamId || task.parentInitiative.teamId;
    const memberCtx = await requireTeamMember(owningTeamId);
    const canReview =
      memberCtx.isMasterAdmin ||
      memberCtx.role === TeamRole.TEAM_OWNER ||
      (memberCtx.role === TeamRole.TEAM_ADMIN &&
        memberCtx.permissions.canReviewTasks === true);

    return {
      success: true,
      data: task,
      permissions: {
        isAdmin: memberCtx.isTeamAdmin,
        canReview,
      },
    };
  } catch (error: any) {
    console.error("[getTaskDetails Error]", error);
    return { success: false, error: formatActionError(error, "تعذر جلب تفاصيل المهمة.") };
  }
}

export type CreateTaskInput = {
  initiativeId: string;
  departmentId?: string | null;
  initiative?: string | null;
  title: string;
  description: string;
  estimatedHours: number;
  priority?: TaskPriority;
  deadline?: Date | null;
  assignedToId?: string | null;
  createdById?: string | null;
  isWeeklyRoutine?: boolean;
  dayOfWeek?: number | null;
  isOpenShift?: boolean;
  checklistItems?: TaskChecklistItem[];
};

export async function createTask(input: CreateTaskInput | FormData) {
  try {
    let rawPayload: Record<string, unknown>;

    if (input instanceof FormData || (input && typeof (input as any).get === "function")) {
      const formData = input as FormData;
      const rawWeekly = formData.get("isWeeklyRoutine") || formData.get("weekly_routine");
      const rawOpenShift = formData.get("isOpenShift") || formData.get("open_shift");
      const rawDay = formData.get("dayOfWeek") || formData.get("day_of_week");
      const rawChecklist = formData.get("checklistItems")?.toString() || "";
      let parsedChecklist: unknown = [];
      if (rawChecklist) {
        try {
          parsedChecklist = JSON.parse(rawChecklist);
        } catch {
          parsedChecklist = [];
        }
      }

      rawPayload = {
        initiativeId: (formData.get("initiativeId") || formData.get("initiative_id") || "").toString(),
        departmentId: (formData.get("departmentId") || formData.get("department_id"))?.toString() || null,
        initiative: (formData.get("initiative") || formData.get("customInitiative"))?.toString() || null,
        title: (formData.get("title") || formData.get("taskTitle") || "").toString(),
        description: (formData.get("description") || formData.get("taskDescription") || "").toString(),
        estimatedHours: (formData.get("estimatedHours") || formData.get("estimated_hours") || "0").toString(),
        priority: (formData.get("priority") || TaskPriority.MEDIUM).toString(),
        deadline: (formData.get("deadline") || "").toString() || null,
        assignedToId: (formData.get("assignedToId") || formData.get("assigned_to_id"))?.toString() || null,
        isWeeklyRoutine: rawWeekly === "true" || rawWeekly === "on" || rawWeekly === "1",
        dayOfWeek: rawDay !== null && rawDay !== "" ? rawDay.toString() : null,
        isOpenShift: rawOpenShift === "true" || rawOpenShift === "on" || rawOpenShift === "1",
        checklistItems: parsedChecklist,
      };
    } else {
      rawPayload = {
        initiativeId: input.initiativeId,
        departmentId: input.departmentId ?? null,
        initiative: input.initiative ?? null,
        title: input.title,
        description: input.description ?? "",
        estimatedHours: input.estimatedHours,
        priority: input.priority ?? TaskPriority.MEDIUM,
        deadline: input.deadline ?? null,
        assignedToId: input.assignedToId ?? null,
        isWeeklyRoutine: Boolean(input.isWeeklyRoutine),
        dayOfWeek: input.isWeeklyRoutine ? (input.dayOfWeek ?? null) : null,
        isOpenShift: Boolean(input.isOpenShift),
        checklistItems: input.checklistItems ?? [],
      };
    }

    const parsed = createTaskSchema.safeParse(rawPayload);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات المهمة غير مكتملة أو غير صالحة.",
      };
    }

    const data = parsed.data;

    const initiativeRecord = await prisma.initiative.findUnique({
      where: { id: data.initiativeId },
      select: { id: true, teamId: true },
    });

    if (!initiativeRecord) {
      return { success: false, error: "المبادرة المحددة غير موجودة." };
    }

    const adminCtx = await requireTeamPermission(
      "canCreateTasks",
      initiativeRecord.teamId
    );

    if (data.departmentId) {
      const dept = await prisma.teamDepartment.findFirst({
        where: { id: data.departmentId, teamId: adminCtx.teamId },
        select: { id: true },
      });
      if (!dept) {
        return { success: false, error: "القسم المحدد لا يتبع هذا الفريق." };
      }
    }

    const effectiveAssignedToId = data.isOpenShift ? null : data.assignedToId;

    if (effectiveAssignedToId) {
      const assigneeMember = await prisma.teamMember.findUnique({
        where: {
          teamId_userId: {
            teamId: adminCtx.teamId,
            userId: effectiveAssignedToId,
          },
        },
        select: { id: true },
      });
      if (!assigneeMember) {
        return { success: false, error: "المتطوع المحدد ليس عضواً في هذا الفريق." };
      }
    }

    const task = await prisma.task.create({
      data: {
        teamId: adminCtx.teamId,
        departmentId: data.departmentId || null,
        initiativeId: initiativeRecord.id,
        initiative: data.initiative || null,
        title: data.title,
        description: data.description,
        estimatedHours: data.estimatedHours,
        priority: data.priority,
        deadline: data.deadline,
        assignedToId: effectiveAssignedToId,
        createdById: adminCtx.userId,
        status: effectiveAssignedToId ? TaskStatus.ASSIGNED : TaskStatus.OPEN,
        isWeeklyRoutine: data.isWeeklyRoutine,
        dayOfWeek: data.isWeeklyRoutine ? (data.dayOfWeek ?? null) : null,
        isOpenShift: data.isOpenShift,
        ...(data.checklistItems.length > 0
          ? { checklistItems: data.checklistItems }
          : {}),
      },
      include: {
        department: {
          select: { id: true, name: true },
        },
        parentInitiative: {
          include: {
            team: true,
          },
        },
      },
    });

    if (effectiveAssignedToId) {
      await dispatchTelegramAlert({
        userId: effectiveAssignedToId,
        eventType: "TASK_ASSIGNED",
        payload: {
          taskId: task.id,
          taskTitle: task.title,
          teamName: task.parentInitiative.team.name,
          hours: task.estimatedHours,
        },
      });
    } else if (data.isOpenShift) {
      await broadcastOpenShiftTask({
        teamId: adminCtx.teamId,
        taskId: task.id,
        taskTitle: task.title,
        teamName: task.parentInitiative.team.name,
        estimatedHours: task.estimatedHours,
      });
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/tasks");
    revalidatePath("/dashboard/open-tasks");
    revalidatePath("/dashboard/my-tasks");
    revalidatePath("/dashboard/calendar");
    return { success: true, data: task };
  } catch (error: any) {
    console.error("[createTask Error]", error);
    return { success: false, error: formatActionError(error, "تعذر إنشاء المهمة في قاعدة البيانات.") };
  }
}

export async function getCalendarTasks(input: {
  monthDate: string | Date;
  teamId?: string;
}) {
  try {
    const teamCtx = await requireTeamMember(input.teamId);

    const baseDate =
      typeof input.monthDate === "string" ? new Date(input.monthDate) : input.monthDate;
    if (Number.isNaN(baseDate.getTime())) {
      return { success: false, error: "تاريخ الشهر غير صالح.", data: [] };
    }

    const currentMonthStart = startOfMonth(baseDate);
    const currentMonthEnd = endOfMonth(baseDate);
    const calendarStart = startOfWeek(currentMonthStart, { weekStartsOn: 0 });
    const calendarEnd = endOfWeek(currentMonthEnd, { weekStartsOn: 0 });

    const standardWhere: any = {
      isWeeklyRoutine: false,
      ...teamScopeWhere(teamCtx.teamId),
      deadline: {
        gte: calendarStart,
        lte: calendarEnd,
      },
    };

    const routineWhere: any = {
      isWeeklyRoutine: true,
      ...teamScopeWhere(teamCtx.teamId),
    };

    if (!teamCtx.isTeamAdmin) {
      standardWhere.assignedToId = teamCtx.userId;
      routineWhere.assignedToId = teamCtx.userId;
    }

    const [standardTasks, routineTasks] = await Promise.all([
      prisma.task.findMany({
        where: standardWhere,
        include: {
          parentInitiative: {
            select: {
              id: true,
              title: true,
              team: { select: { id: true, name: true, slug: true } },
            },
          },
          assignedTo: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
        },
        orderBy: { deadline: "asc" },
      }),
      prisma.task.findMany({
        where: routineWhere,
        include: {
          parentInitiative: {
            select: {
              id: true,
              title: true,
              team: { select: { id: true, name: true, slug: true } },
            },
          },
          assignedTo: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
        },
      }),
    ]);

    const calendarItems: any[] = [];

    for (const task of standardTasks) {
      if (task.deadline) {
        calendarItems.push({
          ...task,
          calendarDate: format(new Date(task.deadline), "yyyy-MM-dd"),
          isProjectedRoutine: false,
        });
      }
    }

    for (const routine of routineTasks) {
      if (routine.dayOfWeek === null || routine.dayOfWeek === undefined) continue;

      let cur = new Date(calendarStart);
      while (cur <= calendarEnd) {
        if (cur.getDay() === routine.dayOfWeek) {
          const dateStr = format(cur, "yyyy-MM-dd");
          calendarItems.push({
            ...routine,
            id: `${routine.id}-projected-${dateStr}`,
            originalTaskId: routine.id,
            calendarDate: dateStr,
            isProjectedRoutine: true,
          });
        }
        cur = addDays(cur, 1);
      }
    }

    return { success: true, data: calendarItems };
  } catch (error: any) {
    console.error("[getCalendarTasks Error]", error);
    return {
      success: false,
      error: formatActionError(error, "تعذر جلب مهام التقويم."),
      data: [],
    };
  }
}

export async function updateTaskStatus(taskId: string, status: TaskStatus) {
  try {
    const parsed = updateTaskStatusSchema.safeParse({ taskId, status });
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message || "بيانات التحديث غير صالحة." };
    }

    const existing = await prisma.task.findUnique({
      where: { id: parsed.data.taskId },
      include: { parentInitiative: { select: { teamId: true } } },
    });

    if (!existing) {
      return { success: false, error: "المهمة غير موجودة." };
    }

    const owningTeamId = existing.teamId || existing.parentInitiative.teamId;
    await requireTeamPermission("canCreateTasks", owningTeamId);

    if (existing.status === TaskStatus.COMPLETED) {
      return {
        success: false,
        error: "لا يمكن تعديل حالة مهمة مكتملة ومعتمدة.",
      };
    }

    if (parsed.data.status === TaskStatus.COMPLETED) {
      return {
        success: false,
        error: "يتم اعتماد المهمة وإكمالها عبر مسار المراجعة والاعتماد فقط.",
      };
    }

    const updated = await prisma.task.update({
      where: { id: parsed.data.taskId },
      data: { status: parsed.data.status },
      include: {
        assignedTo: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
        parentInitiative: {
          select: { id: true, title: true, teamId: true },
        },
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/tasks");
    revalidatePath(`/dashboard/tasks/${parsed.data.taskId}`);
    return { success: true, data: updated };
  } catch (error: any) {
    console.error("[updateTaskStatus Error]", error);
    return { success: false, error: formatActionError(error, "تعذر تحديث حالة المهمة.") };
  }
}

/**
 * Fetches unassigned open-shift tasks (بورصة المهام) scoped to verified team
 */
export async function getOpenShiftTasks(filters?: {
  teamId?: string;
  take?: number;
  skip?: number;
}) {
  try {
    const teamCtx = await requireTeamMember(filters?.teamId);

    const tasks = await prisma.task.findMany({
      where: {
        isOpenShift: true,
        assignedToId: null,
        status: TaskStatus.OPEN,
        ...teamScopeWhere(teamCtx.teamId),
      },
      take: Math.min(Math.max(filters?.take ?? 30, 1), 100),
      skip: Math.max(filters?.skip ?? 0, 0),
      select: {
        id: true,
        title: true,
        description: true,
        estimatedHours: true,
        priority: true,
        status: true,
        deadline: true,
        createdAt: true,
        department: {
          select: { id: true, name: true },
        },
        parentInitiative: {
          select: {
            id: true,
            title: true,
            team: {
              select: { id: true, name: true, slug: true, logoUrl: true },
            },
          },
        },
        createdBy: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return { success: true, data: tasks };
  } catch (error: any) {
    console.error("[getOpenShiftTasks Error]", error);
    return {
      success: false,
      error: formatActionError(error, "تعذر جلب المهام المفتوحة."),
      data: [],
    };
  }
}

/**
 * Atomic conditional self-claim for open shift tasks with strict team-membership verification.
 */
export async function claimOpenTask(taskId: string) {
  try {
    const parsedId = idSchema.safeParse(taskId);
    if (!parsedId.success) {
      return { success: false, error: "معرف المهمة غير صالح." };
    }

    const task = await prisma.task.findUnique({
      where: { id: parsedId.data },
      include: {
        parentInitiative: {
          select: { teamId: true },
        },
      },
    });

    if (!task) {
      return { success: false, error: "المهمة غير موجودة." };
    }

    const owningTeamId = task.teamId || task.parentInitiative.teamId;
    const memberCtx = await requireTeamMember(owningTeamId);

    const claimResult = await prisma.task.updateMany({
      where: {
        id: parsedId.data,
        ...teamScopeWhere(memberCtx.teamId),
        assignedToId: null,
        isOpenShift: true,
        status: TaskStatus.OPEN,
      },
      data: {
        assignedToId: memberCtx.userId,
        teamId: memberCtx.teamId,
        status: TaskStatus.IN_PROGRESS,
      },
    });

    if (claimResult.count === 0) {
      return { success: false, error: "تم استلام هذه المهمة مسبقاً من قِبل متطوع آخر." };
    }

    const updatedTask = await prisma.task.findUnique({ where: { id: parsedId.data } });

    revalidatePath("/dashboard/open-tasks");
    revalidatePath("/dashboard/tasks");
    revalidatePath("/dashboard/my-tasks");
    revalidatePath("/dashboard");

    return { success: true, data: updatedTask };
  } catch (error: any) {
    console.error("[claimOpenTask Error]", error);
    return { success: false, error: formatActionError(error, "تعذر استلام المهمة.") };
  }
}

/**
 * Workload statistics for active team members (خريطة ضغط العمل) — includes ASSIGNED, IN_PROGRESS & IN_REVIEW
 */
export async function getTeamWorkload(teamId?: string) {
  try {
    const adminCtx = await requireTeamAdmin(teamId);

    const members = await prisma.teamMember.findMany({
      where: { teamId: adminCtx.teamId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
            xp: true,
            totalVerifiedHours: true,
            busyUntil: true,
            busyReason: true,
            assignedTasks: {
              where: {
                status: {
                  in: [TaskStatus.ASSIGNED, TaskStatus.IN_PROGRESS, TaskStatus.IN_REVIEW],
                },
                ...teamScopeWhere(adminCtx.teamId),
              },
              select: {
                id: true,
                title: true,
                status: true,
                priority: true,
                deadline: true,
                estimatedHours: true,
              },
            },
          },
        },
        department: {
          select: { id: true, name: true },
        },
      },
      orderBy: { joinedAt: "asc" },
    });

    return { success: true, data: members };
  } catch (error: any) {
    console.error("[getTeamWorkload Error]", error);
    return {
      success: false,
      error: formatActionError(error, "تعذر جلب مؤشر ضغط العمل."),
      data: [],
    };
  }
}

/**
 * Assignee accepts an assigned task (ASSIGNED -> IN_PROGRESS)
 */
export async function acceptTask(taskId: string, _userId?: string) {
  try {
    const parsedId = idSchema.safeParse(taskId);
    if (!parsedId.success) {
      return { success: false, error: "معرف المهمة غير صالح." };
    }

    const task = await prisma.task.findUnique({
      where: { id: parsedId.data },
      include: { parentInitiative: true },
    });

    if (!task) {
      return { success: false, error: "المهمة غير موجودة." };
    }

    const owningTeamId = task.teamId || task.parentInitiative.teamId;
    const memberCtx = await requireTeamMember(owningTeamId);

    if (task.assignedToId && task.assignedToId !== memberCtx.userId) {
      return { success: false, error: "المهمة مسندة لمتطوع آخر." };
    }

    if (task.isOpenShift && !task.assignedToId) {
      const claimResult = await prisma.task.updateMany({
        where: {
          id: parsedId.data,
          ...teamScopeWhere(memberCtx.teamId),
          status: TaskStatus.OPEN,
          isOpenShift: true,
          assignedToId: null,
        },
        data: {
          status: TaskStatus.IN_PROGRESS,
          assignedToId: memberCtx.userId,
          teamId: memberCtx.teamId,
        },
      });
      if (claimResult.count === 0) {
        return {
          success: false,
          error: "تعذر قبول المهمة المفتوحة لأنها استُلمت أو تغيرت حالتها مسبقاً.",
        };
      }
    } else {
      const acceptResult = await prisma.task.updateMany({
        where: {
          id: parsedId.data,
          ...teamScopeWhere(memberCtx.teamId),
          status: TaskStatus.ASSIGNED,
          assignedToId: memberCtx.userId,
        },
        data: {
          status: TaskStatus.IN_PROGRESS,
        },
      });
      if (acceptResult.count === 0) {
        return {
          success: false,
          error: "لا يمكن قبول المهمة لأنها ليست في حالة «مُسنَدة» لك أو تم تحديث حالتها مسبقاً.",
        };
      }
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/tasks");
    revalidatePath(`/dashboard/tasks/${parsedId.data}`);
    revalidatePath("/dashboard/my-tasks");

    return { success: true };
  } catch (error: any) {
    console.error("[acceptTask Error]", error);
    return { success: false, error: formatActionError(error, "فشل قبول المهمة.") };
  }
}

/**
 * Assignee rejects an assigned task (ASSIGNED -> REJECTED)
 */
export async function rejectTask(taskId: string, rejectionReason: string, _userId?: string) {
  try {
    const parsed = rejectTaskSchema.safeParse({ taskId, rejectionReason });
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "يرجى توضيح سبب الاعتذار عن المهمة.",
      };
    }

    const task = await prisma.task.findUnique({
      where: { id: parsed.data.taskId },
      include: {
        parentInitiative: { include: { team: true } },
        assignedTo: true,
      },
    });

    if (!task) {
      return { success: false, error: "المهمة غير موجودة." };
    }

    const owningTeamId = task.teamId || task.parentInitiative.teamId;
    const memberCtx = await requireTeamMember(owningTeamId);

    if (task.assignedToId !== memberCtx.userId && !memberCtx.isTeamAdmin) {
      return { success: false, error: "لا يمكنك الاعتذار عن مهمة مسندة لمتطوع آخر." };
    }

    const updated = await prisma.task.update({
      where: { id: parsed.data.taskId },
      data: {
        status: TaskStatus.REJECTED,
        rejectionReason: parsed.data.rejectionReason,
      },
    });

    const teamAdmins = await prisma.teamMember.findMany({
      where: {
        teamId: owningTeamId,
        role: { in: ["TEAM_OWNER", "TEAM_ADMIN"] },
      },
      select: { userId: true },
    });

    for (const admin of teamAdmins) {
      await dispatchTelegramAlert({
        userId: admin.userId,
        eventType: "TASK_REJECTED" as any,
        payload: {
          taskTitle: task.title,
          teamName: task.parentInitiative.team.name,
          volunteerName: task.assignedTo?.name || task.assignedTo?.email || "المتطوع",
          reason: parsed.data.rejectionReason,
        } as any,
      });
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/tasks");
    revalidatePath(`/dashboard/tasks/${parsed.data.taskId}`);
    revalidatePath("/dashboard/my-tasks");

    return { success: true, data: updated };
  } catch (error: any) {
    console.error("[rejectTask Error]", error);
    return { success: false, error: formatActionError(error, "فشل الاعتذار عن المهمة.") };
  }
}

/**
 * Pure read helper fetching task acceptance checklist and team Drive folder URL for SubmitWorkModal.
 */
export async function getTaskSubmissionContext(taskId: string): Promise<{
  success: boolean;
  data?: { checklistItems: TaskChecklistItem[]; driveFolderUrl: string | null };
  error?: string;
}> {
  try {
    const parsedId = idSchema.safeParse(taskId);
    if (!parsedId.success) {
      return { success: false, error: "معرف المهمة غير صالح." };
    }

    const task = await prisma.task.findUnique({
      where: { id: parsedId.data },
      select: {
        teamId: true,
        checklistItems: true,
        parentInitiative: {
          select: {
            teamId: true,
            team: {
              select: { driveFolderUrl: true },
            },
          },
        },
      },
    });

    if (!task) {
      return { success: false, error: "المهمة غير موجودة." };
    }

    const owningTeamId = task.teamId || task.parentInitiative.teamId;
    await requireTeamMember(owningTeamId);

    return {
      success: true,
      data: {
        checklistItems: parseChecklistItems(task.checklistItems),
        driveFolderUrl: task.parentInitiative.team.driveFolderUrl || null,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: formatActionError(error, "تعذر جلب متطلبات التسليم."),
    };
  }
}

/**
 * Assignee submits work and logs claimed hours (IN_PROGRESS -> IN_REVIEW)
 */
export async function submitTaskWork(input: {
  taskId: string;
  volunteerId?: string;
  submissionText?: string;
  structuredReport?: string;
  submissionUrl?: string;
  deliverableLinks?: DeliverableLinkItem[];
  checklistConfirmed?: boolean;
  isHoursDisputed?: boolean;
  actualHoursSpent?: number;
  disputeReason?: string;
}) {
  try {
    const parsed = submitTaskWorkSchema.safeParse({
      taskId: input.taskId,
      submissionText: input.submissionText,
      structuredReport: input.structuredReport,
      submissionUrl: input.submissionUrl,
      deliverableLinks: input.deliverableLinks ?? [],
      checklistConfirmed: Boolean(input.checklistConfirmed),
      isHoursDisputed: Boolean(input.isHoursDisputed),
      actualHoursSpent: input.isHoursDisputed ? input.actualHoursSpent : undefined,
      disputeReason: input.isHoursDisputed ? input.disputeReason : undefined,
    });

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات تسليم العمل غير صالحة.",
      };
    }

    const data = parsed.data;

    const task = await prisma.task.findUnique({
      where: { id: data.taskId },
      include: {
        parentInitiative: { include: { team: true } },
        assignedTo: true,
      },
    });

    if (!task) {
      return { success: false, error: "المهمة غير موجودة." };
    }

    const owningTeamId = task.teamId || task.parentInitiative.teamId;
    const memberCtx = await requireTeamMember(owningTeamId);

    if (task.assignedToId && task.assignedToId !== memberCtx.userId && !memberCtx.isTeamAdmin) {
      return { success: false, error: "لا يمكنك تسليم عمل لمهمة مسندة لمتطوع آخر." };
    }

    if (task.status === TaskStatus.COMPLETED) {
      return { success: false, error: "تم اعتماد هذه المهمة وإغلاقها مسبقاً." };
    }

    const requiredChecklist = parseChecklistItems(task.checklistItems);
    if (requiredChecklist.length > 0 && !data.checklistConfirmed) {
      return {
        success: false,
        error: "يرجى التحقق من جميع بنود قائمة القبول قبل تسليم العمل.",
      };
    }

    const normalizedDeliverableLinks: DeliverableLinkItem[] =
      data.deliverableLinks.length > 0
        ? data.deliverableLinks
        : data.submissionUrl
        ? [
            {
              label: "رابط العمل المسلّم",
              url: data.submissionUrl,
              category: "FINAL",
            },
          ]
        : [];

    const effectiveReport =
      data.structuredReport || data.submissionText || null;
    const primaryUrl =
      normalizedDeliverableLinks[0]?.url || data.submissionUrl || null;

    const isDisputed = data.isHoursDisputed;
    const actualHours = isDisputed && data.actualHoursSpent ? data.actualHoursSpent : null;
    const dispReason = isDisputed && data.disputeReason ? data.disputeReason : null;
    const claimedHours = isDisputed && actualHours ? actualHours : task.estimatedHours;

    const [updatedTask] = await prisma.$transaction([
      prisma.task.update({
        where: { id: data.taskId },
        data: {
          teamId: owningTeamId,
          status: TaskStatus.IN_REVIEW,
          submissionText: effectiveReport,
          submissionUrl: primaryUrl,
          isHoursDisputed: isDisputed,
          actualHoursSpent: actualHours,
          disputeReason: dispReason,
        },
      }),
      prisma.taskSubmission.create({
        data: {
          taskId: data.taskId,
          volunteerId: memberCtx.userId,
          submittedHours: claimedHours,
          notes: effectiveReport,
          structuredReport: effectiveReport,
          links: normalizedDeliverableLinks.map((l) => l.url),
          deliverableLinks:
            normalizedDeliverableLinks.length > 0
              ? (normalizedDeliverableLinks as unknown as any)
              : undefined,
          status: isDisputed ? SubmissionStatus.DISPUTED : SubmissionStatus.PENDING,
          disputeStatus: isDisputed ? DisputeStatus.OPEN : null,
          disputeReason: dispReason,
          disputedById: isDisputed ? memberCtx.userId : null,
          disputedAt: isDisputed ? new Date() : null,
        },
      }),
    ]);

    const teamAdmins = await prisma.teamMember.findMany({
      where: {
        teamId: owningTeamId,
        role: { in: ["TEAM_OWNER", "TEAM_ADMIN"] },
      },
      select: { userId: true },
    });

    for (const admin of teamAdmins) {
      await dispatchTelegramAlert({
        userId: admin.userId,
        eventType: isDisputed ? "DISPUTE_OPENED" : "WORK_SUBMITTED",
        payload: {
          taskTitle: task.title,
          teamName: task.parentInitiative.team.name,
          volunteerName: task.assignedTo?.name || task.assignedTo?.email || "المتطوع",
          hours: claimedHours,
          disputeReason: dispReason || undefined,
        },
      });
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/tasks");
    revalidatePath(`/dashboard/tasks/${data.taskId}`);
    revalidatePath("/dashboard/approvals");
    revalidatePath("/dashboard/my-tasks");

    return { success: true, data: updatedTask };
  } catch (error: any) {
    console.error("[submitTaskWork Error]", error);
    return { success: false, error: formatActionError(error, "فشل تسليم المهمة.") };
  }
}

/**
 * Single Consolidated, Idempotent, Atomic Task Approval Engine (IN_REVIEW -> COMPLETED).
 * Uses conditional updateMany({ where: { id, teamScope, status: IN_REVIEW } }) so concurrent
 * double-clicks can NEVER double-credit verified hours, XP, or streaks.
 */
export async function approveTask(input: {
  taskId: string;
  reviewerId?: string;
  approvedHours?: number;
  reviewerFeedback?: string;
  submissionId?: string;
}) {
  try {
    const parsed = approveTaskSchema.safeParse({
      taskId: input.taskId,
      submissionId: input.submissionId,
      approvedHours: input.approvedHours,
      reviewerFeedback: input.reviewerFeedback,
    });

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات اعتماد المهمة غير صالحة.",
      };
    }

    const task = await prisma.task.findUnique({
      where: { id: parsed.data.taskId },
      include: {
        parentInitiative: { include: { team: true } },
        assignedTo: {
          select: { id: true, name: true, email: true, portfolioSlug: true },
        },
        submissions: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    if (!task) {
      return { success: false, error: "المهمة غير موجودة." };
    }

    const owningTeamId = task.teamId || task.parentInitiative.teamId;
    const adminCtx = await requireTeamPermission("canReviewTasks", owningTeamId);

    if (task.status !== TaskStatus.IN_REVIEW) {
      return {
        success: false,
        error:
          task.status === TaskStatus.COMPLETED
            ? "تم اعتماد هذه المهمة وإيداع ساعاتها مسبقاً."
            : "لا يمكن اعتماد المهمة إلا عندما تكون في حالة قيد المراجعة.",
      };
    }

    const hoursToCredit =
      parsed.data.approvedHours ??
      (task.isHoursDisputed && task.actualHoursSpent ? task.actualHoursSpent : task.estimatedHours);
    const targetSubmissionId = parsed.data.submissionId || task.submissions[0]?.id;
    const creditUserId = task.assignedToId || task.submissions[0]?.volunteerId || null;
    const now = new Date();
    const submittedAt = task.submissions[0]?.createdAt ?? now;
    const completedOnTime = !task.deadline || submittedAt.getTime() <= task.deadline.getTime();
    const completionMinutes = Math.max(
      1,
      Math.round((now.getTime() - task.createdAt.getTime()) / 60_000)
    );

    const txResult = await prisma.$transaction(async (tx) => {
      const teamConfig = await tx.team.findUnique({
        where: { id: adminCtx.teamId },
        select: { pointsPerHour: true, onTimeBonusPercent: true },
      });

      const { totalPoints } = calculateTaskApprovalPoints({
        verifiedHours: hoursToCredit,
        pointsPerHour: teamConfig?.pointsPerHour ?? 100,
        onTimeBonusPercent: teamConfig?.onTimeBonusPercent ?? 25,
        completedOnTime,
        isOpenShift: task.isOpenShift,
      });

      // Atomic idempotent state transition: only IN_REVIEW -> COMPLETED succeeds
      const lock = await tx.task.updateMany({
        where: {
          id: task.id,
          ...teamScopeWhere(adminCtx.teamId),
          status: TaskStatus.IN_REVIEW,
        },
        data: {
          teamId: adminCtx.teamId,
          status: TaskStatus.COMPLETED,
          pointsAwarded: totalPoints,
          completedAt: now,
        },
      });

      if (lock.count === 0) {
        throw new Error("NOT_IN_REVIEW");
      }

      if (targetSubmissionId) {
        const currentSub = await tx.taskSubmission.findFirst({
          where: { id: targetSubmissionId, taskId: task.id },
          select: { id: true, disputeStatus: true },
        });
        if (!currentSub) {
          throw new Error("SUBMISSION_MISMATCH");
        }
        await tx.taskSubmission.update({
          where: { id: currentSub.id },
          data: {
            status: SubmissionStatus.APPROVED,
            approvedHours: hoursToCredit,
            reviewedAt: now,
            reviewedById: adminCtx.userId,
            reviewerFeedback: parsed.data.reviewerFeedback || "تم اعتماد المهمة وساعات العمل.",
            disputeStatus:
              currentSub.disputeStatus === DisputeStatus.OPEN
                ? DisputeStatus.RESOLVED_APPROVED
                : currentSub.disputeStatus,
            resolvedAt: currentSub.disputeStatus === DisputeStatus.OPEN ? now : undefined,
          },
        });
      }

      if (creditUserId) {
        const assignee = await tx.user.findUnique({
          where: { id: creditUserId },
          select: {
            currentStreak: true,
            maxStreak: true,
            fastestCompletionTime: true,
          },
        });

        const nextStreak = completedOnTime ? (assignee?.currentStreak ?? 0) + 1 : 0;
        const nextMaxStreak = Math.max(assignee?.maxStreak ?? 0, nextStreak);
        const nextFastest =
          assignee?.fastestCompletionTime && assignee.fastestCompletionTime > 0
            ? Math.min(assignee.fastestCompletionTime, completionMinutes)
            : completionMinutes;

        await tx.user.update({
          where: { id: creditUserId },
          data: {
            totalVerifiedHours: { increment: hoursToCredit },
            xp: { increment: totalPoints },
            currentStreak: nextStreak,
            maxStreak: nextMaxStreak,
            ...(completedOnTime ? { timelySubmissions: { increment: 1 } } : {}),
            fastestCompletionTime: nextFastest,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          teamId: adminCtx.teamId,
          actorId: adminCtx.userId,
          action: "TASK_APPROVED",
          entityType: "Task",
          entityId: task.id,
          metadata: {
            taskTitle: task.title,
            volunteerId: creditUserId,
            verifiedHours: hoursToCredit,
            pointsAwarded: totalPoints,
            completedOnTime,
            submissionId: targetSubmissionId ?? null,
          },
        },
      });

      const taskRow = await tx.task.findUnique({ where: { id: task.id } });
      return { taskRow, totalPoints };
    });

    const updatedTask = txResult.taskRow;
    const earnedXp = txResult.totalPoints;

    if (creditUserId) {
      await dispatchTelegramAlert({
        userId: creditUserId,
        eventType: "HOURS_APPROVED",
        payload: {
          taskTitle: task.title,
          hours: hoursToCredit,
          xp: earnedXp,
        } as any,
      });
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/tasks");
    revalidatePath(`/dashboard/tasks/${task.id}`);
    revalidatePath("/dashboard/approvals");
    revalidatePath("/dashboard/reviews");
    revalidatePath("/dashboard/disputes");
    revalidatePath("/dashboard/my-tasks");
    revalidatePath("/dashboard/hall-of-fame");

    const teamSlug = task.parentInitiative?.team?.slug || adminCtx.team.slug;
    if (teamSlug) {
      revalidateTag(getTeamCacheTag(teamSlug), { expire: 0 });
      revalidatePath(`/teams/${teamSlug}`);
    }

    let creditedSlug = task.assignedTo?.portfolioSlug || null;
    if (!creditedSlug && creditUserId) {
      const creditedUser = await prisma.user.findUnique({
        where: { id: creditUserId },
        select: { portfolioSlug: true },
      });
      creditedSlug = creditedUser?.portfolioSlug || null;
    }
    if (creditedSlug) {
      revalidateTag(getUserCacheTag(creditedSlug), { expire: 0 });
      revalidatePath(`/p/${creditedSlug}`);
    }

    return { success: true, data: updatedTask };
  } catch (error: any) {
    if (error?.message === "NOT_IN_REVIEW") {
      return { success: false, error: "تم اعتماد هذه المهمة أو تغيرت حالتها مسبقاً." };
    }
    if (error?.message === "SUBMISSION_MISMATCH") {
      return { success: false, error: "التسليم المحدد لا يتبع هذه المهمة أو غير مصرح بتعديله." };
    }
    console.error("[approveTask Error]", error);
    return { success: false, error: formatActionError(error, "فشل اعتماد المهمة.") };
  }
}

/**
 * Manager requests changes on submitted work (IN_REVIEW -> IN_PROGRESS)
 */
export async function requestTaskChanges(input: {
  taskId: string;
  reviewerId?: string;
  feedback?: string;
}) {
  try {
    const parsed = requestTaskChangesSchema.safeParse({
      taskId: input.taskId,
      feedback: input.feedback ?? "",
    });

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "يرجى كتابة ملاحظات التعديل المطلوبة.",
      };
    }

    const task = await prisma.task.findUnique({
      where: { id: parsed.data.taskId },
      include: {
        parentInitiative: { include: { team: true } },
        assignedTo: true,
      },
    });

    if (!task) {
      return { success: false, error: "المهمة غير موجودة." };
    }

    const owningTeamId = task.teamId || task.parentInitiative.teamId;
    const adminCtx = await requireTeamPermission("canReviewTasks", owningTeamId);

    const [updated] = await prisma.$transaction([
      prisma.task.update({
        where: { id: task.id },
        data: { status: TaskStatus.IN_PROGRESS },
      }),
      prisma.taskComment.create({
        data: {
          taskId: task.id,
          authorId: adminCtx.userId,
          content: `طلب تعديل من المشرف:\n${parsed.data.feedback}`,
        },
      }),
    ]);

    if (task.assignedToId) {
      await dispatchTelegramAlert({
        userId: task.assignedToId,
        eventType: "HOURS_REJECTED",
        payload: {
          taskId: task.id,
          taskTitle: task.title,
          teamName: task.parentInitiative.team.name,
          reason: parsed.data.feedback,
        },
      });
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/tasks");
    revalidatePath(`/dashboard/tasks/${task.id}`);
    revalidatePath("/dashboard/approvals");
    revalidatePath("/dashboard/my-tasks");

    return { success: true, data: updated };
  } catch (error: any) {
    console.error("[requestTaskChanges Error]", error);
    return { success: false, error: formatActionError(error, "فشل طلب التعديلات.") };
  }
}

// =============================================================================
// CONSOLIDATED APPROVAL & DISPUTE ACTIONS (formerly in lib/actions/submissions.ts)
// =============================================================================

export async function getPendingSubmissions(
  teamId?: string,
  options?: { take?: number; skip?: number }
) {
  try {
    const adminCtx = await requireTeamPermission("canReviewTasks", teamId);

    const submissions = await prisma.taskSubmission.findMany({
      where: {
        status: {
          in: [SubmissionStatus.PENDING, SubmissionStatus.DISPUTED],
        },
        task: teamScopeWhere(adminCtx.teamId),
      },
      take: Math.min(Math.max(options?.take ?? 20, 1), 100),
      skip: Math.max(options?.skip ?? 0, 0),
      include: {
        task: {
          include: {
            parentInitiative: {
              select: { id: true, title: true, team: { select: { id: true, name: true } } },
            },
          },
        },
        volunteer: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
            totalVerifiedHours: true,
            portfolioSlug: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return { success: true, data: submissions };
  } catch (error: any) {
    console.error("[getPendingSubmissions Error]", error);
    return {
      success: false,
      error: formatActionError(error, "تعذر جلب التسليمات المعلقة."),
    };
  }
}

export async function getDisputedSubmissions(
  teamId?: string,
  options?: { take?: number; skip?: number }
) {
  try {
    const adminCtx = await requireTeamPermission("canReviewTasks", teamId);

    const submissions = await prisma.taskSubmission.findMany({
      where: {
        OR: [
          { status: SubmissionStatus.DISPUTED },
          { disputeStatus: DisputeStatus.OPEN },
          { disputeStatus: DisputeStatus.UNDER_REVIEW },
        ],
        task: teamScopeWhere(adminCtx.teamId),
      },
      take: Math.min(Math.max(options?.take ?? 20, 1), 100),
      skip: Math.max(options?.skip ?? 0, 0),
      include: {
        task: {
          include: {
            parentInitiative: {
              select: { id: true, title: true, team: { select: { id: true, name: true } } },
            },
          },
        },
        volunteer: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
            totalVerifiedHours: true,
            portfolioSlug: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return { success: true, data: submissions };
  } catch (error: any) {
    console.error("[getDisputedSubmissions Error]", error);
    return {
      success: false,
      error: formatActionError(error, "تعذر جلب الاعتراضات."),
    };
  }
}

export async function getMyDisputes(
  _volunteerId?: string,
  options?: { take?: number; skip?: number }
) {
  try {
    const auth = await requireSession();

    const submissions = await prisma.taskSubmission.findMany({
      where: {
        volunteerId: auth.userId,
        OR: [
          { status: SubmissionStatus.DISPUTED },
          { disputeStatus: { not: null } },
        ],
      },
      take: Math.min(Math.max(options?.take ?? 20, 1), 100),
      skip: Math.max(options?.skip ?? 0, 0),
      include: {
        task: {
          include: {
            parentInitiative: {
              select: { id: true, title: true, team: { select: { id: true, name: true } } },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return { success: true, data: submissions };
  } catch (error: any) {
    console.error("[getMyDisputes Error]", error);
    return {
      success: false,
      error: formatActionError(error, "تعذر جلب اعتراضاتك."),
    };
  }
}

/**
 * Delegates submission approval directly to the unified atomic approveTask engine.
 */
export async function approveSubmission(input: {
  submissionId: string;
  approvedHours: number;
  reviewerFeedback?: string;
  reviewerId?: string;
}) {
  try {
    const parsed = approveSubmissionSchema.safeParse({
      submissionId: input.submissionId,
      approvedHours: input.approvedHours,
      reviewerFeedback: input.reviewerFeedback,
    });

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات اعتماد التسليم غير صالحة.",
      };
    }

    const submission = await prisma.taskSubmission.findUnique({
      where: { id: parsed.data.submissionId },
      select: { id: true, taskId: true },
    });

    if (!submission) {
      return { success: false, error: "التسليم غير موجود." };
    }

    return approveTask({
      taskId: submission.taskId,
      submissionId: submission.id,
      approvedHours: parsed.data.approvedHours,
      reviewerFeedback: parsed.data.reviewerFeedback,
    });
  } catch (error: any) {
    console.error("[approveSubmission Error]", error);
    return { success: false, error: formatActionError(error, "فشل اعتماد التسليم.") };
  }
}

export async function rejectSubmission(input: {
  submissionId: string;
  rejectionReason: string;
  reviewerId?: string;
}) {
  try {
    const parsed = rejectSubmissionSchema.safeParse({
      submissionId: input.submissionId,
      rejectionReason: input.rejectionReason,
    });

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "يرجى توضيح سبب رفض التسليم.",
      };
    }

    const submission = await prisma.taskSubmission.findUnique({
      where: { id: parsed.data.submissionId },
      include: {
        task: {
          include: {
            parentInitiative: { select: { teamId: true } },
          },
        },
      },
    });

    if (!submission) {
      return { success: false, error: "التسليم غير موجود." };
    }

    const owningTeamId = submission.task.teamId || submission.task.parentInitiative.teamId;
    const adminCtx = await requireTeamPermission("canReviewTasks", owningTeamId);

    const [updatedSubmission] = await prisma.$transaction([
      prisma.taskSubmission.update({
        where: { id: submission.id },
        data: {
          status: SubmissionStatus.REJECTED,
          reviewerFeedback: parsed.data.rejectionReason,
          reviewedAt: new Date(),
          reviewedById: adminCtx.userId,
        },
      }),
      prisma.task.update({
        where: { id: submission.taskId },
        data: {
          status: TaskStatus.IN_PROGRESS,
        },
      }),
    ]);

    await dispatchTelegramAlert({
      userId: submission.volunteerId,
      eventType: "HOURS_REJECTED",
      payload: {
        taskTitle: submission.task.title,
        reason: parsed.data.rejectionReason,
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/approvals");
    revalidatePath("/dashboard/reviews");
    revalidatePath("/dashboard/tasks");
    revalidatePath(`/dashboard/tasks/${submission.taskId}`);

    return { success: true, data: updatedSubmission };
  } catch (error: any) {
    console.error("[rejectSubmission Error]", error);
    return { success: false, error: formatActionError(error, "فشل رفض التسليم.") };
  }
}

export async function resolveDispute(input: {
  submissionId: string;
  resolution: "RESOLVED_APPROVED" | "RESOLVED_REJECTED";
  approvedHours: number;
  resolutionNotes: string;
  reviewerId?: string;
}) {
  try {
    const parsed = resolveDisputeSchema.safeParse({
      submissionId: input.submissionId,
      resolution: input.resolution,
      approvedHours: input.approvedHours,
      resolutionNotes: input.resolutionNotes,
    });

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات تسوية الاعتراض غير صالحة.",
      };
    }

    const submission = await prisma.taskSubmission.findUnique({
      where: { id: parsed.data.submissionId },
      include: {
        task: {
          include: {
            parentInitiative: { select: { teamId: true } },
          },
        },
      },
    });

    if (!submission) {
      return { success: false, error: "التسليم غير موجود." };
    }

    const owningTeamId = submission.task.teamId || submission.task.parentInitiative.teamId;
    const adminCtx = await requireTeamPermission("canReviewTasks", owningTeamId);

    const isApproved = parsed.data.resolution === "RESOLVED_APPROVED";
    const hoursToCredit = isApproved ? parsed.data.approvedHours : 0;
    const now = new Date();
    const completedOnTime =
      !submission.task.deadline ||
      submission.createdAt.getTime() <= submission.task.deadline.getTime();
    const completionMinutes = Math.max(
      1,
      Math.round((now.getTime() - submission.task.createdAt.getTime()) / 60_000)
    );

    const updatedSubmission = await prisma.$transaction(async (tx) => {
      let earnedXp = 0;
      if (isApproved) {
        const teamConfig = await tx.team.findUnique({
          where: { id: adminCtx.teamId },
          select: { pointsPerHour: true, onTimeBonusPercent: true },
        });
        if (hoursToCredit > 0) {
          earnedXp = calculateTaskApprovalPoints({
            verifiedHours: hoursToCredit,
            pointsPerHour: teamConfig?.pointsPerHour ?? 100,
            onTimeBonusPercent: teamConfig?.onTimeBonusPercent ?? 25,
            completedOnTime,
            isOpenShift: submission.task.isOpenShift,
          }).totalPoints;
        }

        const taskLock = await tx.task.updateMany({
          where: {
            id: submission.taskId,
            ...teamScopeWhere(adminCtx.teamId),
            status: TaskStatus.IN_REVIEW,
          },
          data: {
            teamId: adminCtx.teamId,
            status: TaskStatus.COMPLETED,
            pointsAwarded: earnedXp,
            completedAt: now,
          },
        });

        if (taskLock.count === 0) {
          throw new Error("ALREADY_RESOLVED");
        }
      } else {
        await tx.task.update({
          where: { id: submission.taskId },
          data: { status: TaskStatus.IN_PROGRESS },
        });
      }

      const subLock = await tx.taskSubmission.updateMany({
        where: {
          id: submission.id,
          disputeStatus: {
            notIn: [DisputeStatus.RESOLVED_APPROVED, DisputeStatus.RESOLVED_REJECTED],
          },
        },
        data: {
          status: isApproved ? SubmissionStatus.APPROVED : SubmissionStatus.REJECTED,
          disputeStatus: parsed.data.resolution as DisputeStatus,
          approvedHours: hoursToCredit,
          disputeResolutionNotes: parsed.data.resolutionNotes,
          resolvedAt: now,
          reviewedAt: now,
          reviewedById: adminCtx.userId,
        },
      });

      if (subLock.count === 0) {
        throw new Error("ALREADY_RESOLVED");
      }

      if (isApproved && hoursToCredit > 0) {
        const assignee = await tx.user.findUnique({
          where: { id: submission.volunteerId },
          select: {
            currentStreak: true,
            maxStreak: true,
            fastestCompletionTime: true,
          },
        });

        const nextStreak = completedOnTime ? (assignee?.currentStreak ?? 0) + 1 : 0;
        const nextMaxStreak = Math.max(assignee?.maxStreak ?? 0, nextStreak);
        const nextFastest =
          assignee?.fastestCompletionTime && assignee.fastestCompletionTime > 0
            ? Math.min(assignee.fastestCompletionTime, completionMinutes)
            : completionMinutes;

        await tx.user.update({
          where: { id: submission.volunteerId },
          data: {
            totalVerifiedHours: { increment: hoursToCredit },
            xp: { increment: earnedXp },
            currentStreak: nextStreak,
            maxStreak: nextMaxStreak,
            ...(completedOnTime ? { timelySubmissions: { increment: 1 } } : {}),
            fastestCompletionTime: nextFastest,
          },
        });
      }

      if (isApproved) {
        await tx.auditLog.create({
          data: {
            teamId: adminCtx.teamId,
            actorId: adminCtx.userId,
            action: "DISPUTE_APPROVED",
            entityType: "Task",
            entityId: submission.taskId,
            metadata: {
              taskTitle: submission.task.title,
              volunteerId: submission.volunteerId,
              verifiedHours: hoursToCredit,
              pointsAwarded: earnedXp,
              completedOnTime,
              submissionId: submission.id,
            },
          },
        });
      }

      return tx.taskSubmission.findUnique({ where: { id: submission.id } });
    });

    await dispatchTelegramAlert({
      userId: submission.volunteerId,
      eventType: "DISPUTE_RESOLVED",
      payload: {
        taskTitle: submission.task.title,
        hours: hoursToCredit,
        resolutionNotes: parsed.data.resolutionNotes,
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/tasks");
    revalidatePath(`/dashboard/tasks/${submission.taskId}`);
    revalidatePath("/dashboard/approvals");
    revalidatePath("/dashboard/reviews");
    revalidatePath("/dashboard/disputes");
    revalidatePath("/dashboard/hall-of-fame");

    if (adminCtx.team.slug) {
      revalidateTag(getTeamCacheTag(adminCtx.team.slug), { expire: 0 });
      revalidatePath(`/teams/${adminCtx.team.slug}`);
    }
    const disputedUser = await prisma.user.findUnique({
      where: { id: submission.volunteerId },
      select: { portfolioSlug: true },
    });
    if (disputedUser?.portfolioSlug) {
      revalidateTag(getUserCacheTag(disputedUser.portfolioSlug), { expire: 0 });
      revalidatePath(`/p/${disputedUser.portfolioSlug}`);
    }

    return { success: true, data: updatedSubmission };
  } catch (error: any) {
    if (error?.message === "ALREADY_RESOLVED") {
      return { success: false, error: "تم البت في هذا الاعتراض أو اعتماد المهمة مسبقاً." };
    }
    console.error("[resolveDispute Error]", error);
    return { success: false, error: formatActionError(error, "فشل تسوية الاعتراض.") };
  }
}
