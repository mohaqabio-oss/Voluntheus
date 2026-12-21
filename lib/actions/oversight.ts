"use server";

import crypto from "crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { GlobalRole, SubmissionStatus, TaskStatus } from "@prisma/client";
import { z } from "zod";
import {
  isAuthGuardError,
  requireMasterAdmin,
  requireOversightSupervisor,
  type OversightEntitySummary,
} from "@/lib/auth-guards";
import { formatArabicMonthYear } from "@/lib/arabic-labels";
import { mediaUrlSchema } from "@/lib/media-validation";
import { prisma } from "@/lib/prisma";
import { getTeamCacheTag } from "@/lib/server/public-cache";
import { getTerminology } from "@/lib/terminology";

const idSchema = z.string().trim().min(1, "المعرّف مطلوب.").max(64);

const createEntitySchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "اسم الجهة الراعية يجب أن يكون 3 أحرف على الأقل.")
    .max(180, "اسم الجهة طويل جداً."),
  slug: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((v) => (typeof v === "string" ? v.trim() : ""))
    .refine((v) => v.length <= 120, { message: "المعرّف طويل جداً." }),
  logoUrl: mediaUrlSchema.nullable().optional(),
  description: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((v) => (typeof v === "string" ? v.trim() : ""))
    .refine((v) => v.length <= 3000, { message: "الوصف طويل جداً." })
    .transform((v) => (v ? v : null)),
});

const assignSupervisorSchema = z.object({
  entityId: idSchema,
  email: z
    .string()
    .trim()
    .email("صيغة البريد الإلكتروني غير صحيحة.")
    .max(200),
  jobTitle: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((v) => (typeof v === "string" ? v.trim() : ""))
    .refine((v) => v.length <= 120, {
      message: "المسمى الوظيفي طويل جداً.",
    })
    .transform((v) => (v ? v : null)),
});

const updateTeamOversightSchema = z.object({
  teamId: idSchema,
  oversightEntityId: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((v) => (typeof v === "string" && v.trim() ? v.trim() : null)),
  isOfficiallyVerified: z.boolean(),
  governorate: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((v) => (typeof v === "string" ? v.trim() : ""))
    .refine((v) => v.length <= 80, { message: "اسم المحافظة طويل جداً." })
    .transform((v) => (v ? v : null)),
  officialRegNumber: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((v) => (typeof v === "string" ? v.trim() : ""))
    .refine((v) => v.length <= 80, {
      message: "رقم التسجيل الرسمي طويل جداً.",
    })
    .transform((v) => (v ? v : null)),
});

function formatActionError(error: unknown, fallback: string): string {
  if (isAuthGuardError(error)) return error.message;
  if (error instanceof z.ZodError) return error.issues[0]?.message || fallback;
  return fallback;
}

function normalizeSlug(raw: string, fallbackPrefix: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
  if (cleaned.length >= 2) return cleaned;
  return `${fallbackPrefix}-${crypto.randomBytes(3).toString("hex")}`;
}

// =============================================================================
// MASTER ADMIN OVERSIGHT MANAGEMENT
// =============================================================================

export interface OversightAdminEntityRow {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  description: string | null;
  createdAt: string;
  teamsCount: number;
  supervisors: Array<{
    id: string;
    userId: string;
    jobTitle: string | null;
    userName: string | null;
    userEmail: string;
  }>;
}

export interface OversightAdminTeamRow {
  id: string;
  name: string;
  slug: string;
  teamType: string;
  oversightEntityId: string | null;
  isOfficiallyVerified: boolean;
  governorate: string | null;
  officialRegNumber: string | null;
}

export async function getOversightAdminOverview(): Promise<{
  success: boolean;
  entities: OversightAdminEntityRow[];
  teams: OversightAdminTeamRow[];
  error?: string;
}> {
  try {
    await requireMasterAdmin();

    const [entities, teams] = await Promise.all([
      prisma.oversightEntity.findMany({
        include: {
          _count: { select: { teams: true } },
          supervisors: {
            include: {
              user: { select: { id: true, name: true, email: true } },
            },
            orderBy: { createdAt: "asc" },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.team.findMany({
        select: {
          id: true,
          name: true,
          slug: true,
          teamType: true,
          oversightEntityId: true,
          isOfficiallyVerified: true,
          governorate: true,
          officialRegNumber: true,
        },
        orderBy: { name: "asc" },
      }),
    ]);

    return {
      success: true,
      entities: entities.map((e) => ({
        id: e.id,
        name: e.name,
        slug: e.slug,
        logoUrl: e.logoUrl,
        description: e.description,
        createdAt: e.createdAt.toISOString(),
        teamsCount: e._count.teams,
        supervisors: e.supervisors.map((s) => ({
          id: s.id,
          userId: s.userId,
          jobTitle: s.jobTitle,
          userName: s.user.name,
          userEmail: s.user.email,
        })),
      })),
      teams,
    };
  } catch (error) {
    console.error("[getOversightAdminOverview Error]", error);
    return {
      success: false,
      entities: [],
      teams: [],
      error: formatActionError(error, "تعذر تحميل بيانات الجهات الرقابية."),
    };
  }
}

export async function createOversightEntity(input: {
  name: string;
  slug?: string;
  logoUrl?: string | null;
  description?: string | null;
}) {
  try {
    await requireMasterAdmin();
    const parsed = createEntitySchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات الجهة غير صالحة.",
      };
    }

    let slug = normalizeSlug(parsed.data.slug || parsed.data.name, "entity");
    const existingSlug = await prisma.oversightEntity.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (existingSlug) {
      slug = `${slug}-${crypto.randomBytes(2).toString("hex")}`;
    }

    const entity = await prisma.oversightEntity.create({
      data: {
        name: parsed.data.name,
        slug,
        logoUrl: parsed.data.logoUrl || null,
        description: parsed.data.description,
      },
    });

    revalidatePath("/dashboard/admin/settings");
    revalidatePath("/oversight");
    revalidatePath("/oversight/report");

    return { success: true, data: entity };
  } catch (error) {
    console.error("[createOversightEntity Error]", error);
    return {
      success: false,
      error: formatActionError(error, "تعذر إنشاء الجهة الرقابية."),
    };
  }
}

export async function deleteOversightEntity(entityId: string) {
  try {
    await requireMasterAdmin();
    const validId = idSchema.parse(entityId);

    const linkedTeams = await prisma.team.findMany({
      where: { oversightEntityId: validId },
      select: { slug: true },
    });

    await prisma.oversightEntity.delete({
      where: { id: validId },
    });

    for (const t of linkedTeams) {
      revalidateTag(getTeamCacheTag(t.slug), { expire: 0 });
      revalidatePath(`/teams/${t.slug}`);
    }
    revalidatePath("/dashboard/admin/settings");
    revalidatePath("/oversight");
    revalidatePath("/oversight/report");

    return { success: true };
  } catch (error) {
    console.error("[deleteOversightEntity Error]", error);
    return {
      success: false,
      error: formatActionError(error, "تعذر حذف الجهة الرقابية."),
    };
  }
}

export async function assignOversightSupervisor(input: {
  entityId: string;
  email: string;
  jobTitle?: string | null;
}) {
  try {
    await requireMasterAdmin();
    const parsed = assignSupervisorSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات المشرف غير صالحة.",
      };
    }

    const [entity, targetUser] = await Promise.all([
      prisma.oversightEntity.findUnique({
        where: { id: parsed.data.entityId },
        select: { id: true, name: true },
      }),
      prisma.user.findUnique({
        where: { email: parsed.data.email.toLowerCase() },
        select: { id: true, name: true, email: true, globalRole: true },
      }),
    ]);

    if (!entity) {
      return { success: false, error: "الجهة الرقابية غير موجودة." };
    }

    if (!targetUser) {
      return {
        success: false,
        error: `لم يتم العثور على مستخدم مسجل بالبريد "${parsed.data.email}".`,
      };
    }

    await prisma.$transaction(async (tx) => {
      await tx.oversightSupervisor.upsert({
        where: {
          entityId_userId: {
            entityId: entity.id,
            userId: targetUser.id,
          },
        },
        update: {
          jobTitle: parsed.data.jobTitle,
        },
        create: {
          entityId: entity.id,
          userId: targetUser.id,
          jobTitle: parsed.data.jobTitle,
        },
      });

      if (targetUser.globalRole === GlobalRole.USER) {
        await tx.user.update({
          where: { id: targetUser.id },
          data: { globalRole: GlobalRole.OFFICIAL_SUPERVISOR },
        });
      }
    });

    revalidatePath("/dashboard/admin/settings");
    revalidatePath("/oversight");

    return { success: true };
  } catch (error) {
    console.error("[assignOversightSupervisor Error]", error);
    return {
      success: false,
      error: formatActionError(error, "تعذر تعيين المشرف الرسمي."),
    };
  }
}

export async function removeOversightSupervisor(supervisorId: string) {
  try {
    await requireMasterAdmin();
    const validId = idSchema.parse(supervisorId);

    const existing = await prisma.oversightSupervisor.findUnique({
      where: { id: validId },
      select: {
        id: true,
        userId: true,
        user: { select: { globalRole: true } },
      },
    });

    if (!existing) {
      return { success: false, error: "سجل المشرف غير موجود." };
    }

    await prisma.$transaction(async (tx) => {
      await tx.oversightSupervisor.delete({
        where: { id: existing.id },
      });

      const remaining = await tx.oversightSupervisor.count({
        where: { userId: existing.userId },
      });

      if (
        remaining === 0 &&
        existing.user.globalRole === GlobalRole.OFFICIAL_SUPERVISOR
      ) {
        await tx.user.update({
          where: { id: existing.userId },
          data: { globalRole: GlobalRole.USER },
        });
      }
    });

    revalidatePath("/dashboard/admin/settings");
    revalidatePath("/oversight");

    return { success: true };
  } catch (error) {
    console.error("[removeOversightSupervisor Error]", error);
    return {
      success: false,
      error: formatActionError(error, "تعذر إزالة المشرف الرسمي."),
    };
  }
}

export async function updateTeamOversightLink(input: {
  teamId: string;
  oversightEntityId: string | null;
  isOfficiallyVerified: boolean;
  governorate?: string | null;
  officialRegNumber?: string | null;
}) {
  try {
    await requireMasterAdmin();
    const parsed = updateTeamOversightSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات ربط الفريق غير صالحة.",
      };
    }

    if (parsed.data.oversightEntityId) {
      const entityExists = await prisma.oversightEntity.findUnique({
        where: { id: parsed.data.oversightEntityId },
        select: { id: true },
      });
      if (!entityExists) {
        return { success: false, error: "الجهة الرقابية المحددة غير موجودة." };
      }
    }

    const updated = await prisma.team.update({
      where: { id: parsed.data.teamId },
      data: {
        oversightEntityId: parsed.data.oversightEntityId,
        isOfficiallyVerified: parsed.data.oversightEntityId
          ? parsed.data.isOfficiallyVerified
          : false,
        governorate: parsed.data.governorate,
        officialRegNumber: parsed.data.officialRegNumber,
      },
      select: {
        id: true,
        slug: true,
      },
    });

    revalidateTag(getTeamCacheTag(updated.slug), { expire: 0 });
    revalidatePath(`/teams/${updated.slug}`);
    revalidatePath("/dashboard/admin/settings");
    revalidatePath("/oversight");
    revalidatePath("/oversight/report");

    return { success: true };
  } catch (error) {
    console.error("[updateTeamOversightLink Error]", error);
    return {
      success: false,
      error: formatActionError(error, "تعذر تحديث ربط وتوثيق الفريق."),
    };
  }
}

// =============================================================================
// STRICT READ-ONLY OVERSIGHT PORTAL QUERIES
// =============================================================================

export interface OversightTeamMetricRow {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  teamType: string;
  teamTypeBadge: string;
  governorate: string | null;
  officialRegNumber: string | null;
  isOfficiallyVerified: boolean;
  totalMembersCount: number;
  activeMembersThisMonth: number;
  monthVerifiedHours: number;
  totalVerifiedHours: number;
  projectsAndEventsCount: number;
  onTimeRatePercent: number | null;
  isActiveThisMonth: boolean;
}

export interface OversightDashboardPayload {
  entity: OversightEntitySummary | null;
  entities: OversightEntitySummary[];
  isMasterAdmin: boolean;
  supervisorTitle: string | null;
  currentMonth: number;
  currentYear: number;
  kpis: {
    totalTeams: number;
    activeTeamsThisMonth: number;
    totalVerifiedHours: number;
    totalProjectsAndEvents: number;
  };
  teams: OversightTeamMetricRow[];
}

export async function getOversightDashboardData(
  requestedEntityId?: string
): Promise<{
  success: boolean;
  data: OversightDashboardPayload;
  error?: string;
}> {
  const now = new Date();
  const currentYear = now.getUTCFullYear();
  const currentMonth = now.getUTCMonth() + 1;
  const monthStart = new Date(Date.UTC(currentYear, currentMonth - 1, 1));

  try {
    const ctx = await requireOversightSupervisor(requestedEntityId);

    if (!ctx.entity) {
      return {
        success: true,
        data: {
          entity: null,
          entities: ctx.entities,
          isMasterAdmin: ctx.isMasterAdmin,
          supervisorTitle: ctx.supervisorTitle,
          currentMonth,
          currentYear,
          kpis: {
            totalTeams: 0,
            activeTeamsThisMonth: 0,
            totalVerifiedHours: 0,
            totalProjectsAndEvents: 0,
          },
          teams: [],
        },
      };
    }

    const teams = await prisma.team.findMany({
      where: { oversightEntityId: ctx.entity.id },
      select: {
        id: true,
        name: true,
        slug: true,
        logoUrl: true,
        teamType: true,
        governorate: true,
        officialRegNumber: true,
        isOfficiallyVerified: true,
        _count: {
          select: {
            members: true,
            projects: true,
            initiatives: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });

    const teamIds = teams.map((t) => t.id);

    const [allTimeGroups, currentMonthTasks] =
      teamIds.length > 0
        ? await Promise.all([
            prisma.task.groupBy({
              by: ["teamId"],
              where: {
                teamId: { in: teamIds },
                status: TaskStatus.COMPLETED,
              },
              _sum: {
                actualHoursSpent: true,
                estimatedHours: true,
              },
              _count: { _all: true },
            }),
            prisma.task.findMany({
              where: {
                teamId: { in: teamIds },
                status: TaskStatus.COMPLETED,
                completedAt: { gte: monthStart },
              },
              select: {
                id: true,
                teamId: true,
                assignedToId: true,
                estimatedHours: true,
                actualHoursSpent: true,
                deadline: true,
                completedAt: true,
                updatedAt: true,
                submissions: {
                  where: { status: SubmissionStatus.APPROVED },
                  select: {
                    approvedHours: true,
                    submittedHours: true,
                    createdAt: true,
                  },
                  orderBy: { reviewedAt: "desc" },
                  take: 1,
                },
              },
              take: 2000,
            }),
          ])
        : [[], []];

    const allTimeHoursByTeam = new Map<string, number>();
    for (const g of allTimeGroups) {
      if (!g.teamId) continue;
      allTimeHoursByTeam.set(
        g.teamId,
        g._sum.actualHoursSpent ?? g._sum.estimatedHours ?? 0
      );
    }

    const monthTasksByTeam = new Map<string, typeof currentMonthTasks>();
    for (const task of currentMonthTasks) {
      if (!task.teamId) continue;
      const bucket = monthTasksByTeam.get(task.teamId);
      if (bucket) {
        bucket.push(task);
      } else {
        monthTasksByTeam.set(task.teamId, [task]);
      }
    }

    const teamRows: OversightTeamMetricRow[] = teams.map((team) => {
      const terms = getTerminology(team.teamType);
      const teamMonthTasks = monthTasksByTeam.get(team.id) ?? [];

      let monthHours = 0;
      let monthCompletedCount = 0;
      let deadlineTasksCount = 0;
      let onTimeTasksCount = 0;
      const activeUserIdsThisMonth = new Set<string>();

      for (const t of teamMonthTasks) {
        const sub = t.submissions[0];
        const hours =
          sub?.approvedHours ??
          sub?.submittedHours ??
          t.actualHoursSpent ??
          t.estimatedHours ??
          0;
        const doneAt = t.completedAt ?? t.updatedAt;
        monthHours += hours;
        monthCompletedCount += 1;
        if (t.assignedToId) {
          activeUserIdsThisMonth.add(t.assignedToId);
        }

        if (t.deadline) {
          deadlineTasksCount += 1;
          const submittedOrDoneAt = sub?.createdAt ?? doneAt;
          if (submittedOrDoneAt.getTime() <= t.deadline.getTime()) {
            onTimeTasksCount += 1;
          }
        }
      }

      const totalHours = Math.max(allTimeHoursByTeam.get(team.id) ?? 0, monthHours);
      const projectsAndEventsCount =
        team._count.projects + team._count.initiatives;

      return {
        id: team.id,
        name: team.name,
        slug: team.slug,
        logoUrl: team.logoUrl,
        teamType: team.teamType,
        teamTypeBadge: terms.typeBadge,
        governorate: team.governorate,
        officialRegNumber: team.officialRegNumber,
        isOfficiallyVerified: team.isOfficiallyVerified,
        totalMembersCount: team._count.members,
        activeMembersThisMonth: activeUserIdsThisMonth.size,
        monthVerifiedHours: Number(monthHours.toFixed(1)),
        totalVerifiedHours: Number(totalHours.toFixed(1)),
        projectsAndEventsCount,
        onTimeRatePercent:
          deadlineTasksCount > 0
            ? Math.round((onTimeTasksCount / deadlineTasksCount) * 100)
            : teamMonthTasks.length > 0
            ? 100
            : null,
        isActiveThisMonth: monthCompletedCount > 0 || monthHours > 0,
      };
    });

    const kpis = {
      totalTeams: teamRows.length,
      activeTeamsThisMonth: teamRows.filter((r) => r.isActiveThisMonth).length,
      totalVerifiedHours: Number(
        teamRows.reduce((s, r) => s + r.totalVerifiedHours, 0).toFixed(1)
      ),
      totalProjectsAndEvents: teamRows.reduce(
        (s, r) => s + r.projectsAndEventsCount,
        0
      ),
    };

    return {
      success: true,
      data: {
        entity: ctx.entity,
        entities: ctx.entities,
        isMasterAdmin: ctx.isMasterAdmin,
        supervisorTitle: ctx.supervisorTitle,
        currentMonth,
        currentYear,
        kpis,
        teams: teamRows,
      },
    };
  } catch (error) {
    console.error("[getOversightDashboardData Error]", error);
    return {
      success: false,
      data: {
        entity: null,
        entities: [],
        isMasterAdmin: false,
        supervisorTitle: null,
        currentMonth,
        currentYear,
        kpis: {
          totalTeams: 0,
          activeTeamsThisMonth: 0,
          totalVerifiedHours: 0,
          totalProjectsAndEvents: 0,
        },
        teams: [],
      },
      error: formatActionError(error, "تعذر تحميل بيانات لوحة الرقابة."),
    };
  }
}

export interface OversightReportPayload {
  entity: OversightEntitySummary | null;
  entities: OversightEntitySummary[];
  isMasterAdmin: boolean;
  supervisorTitle: string | null;
  month: number;
  year: number;
  monthLabelAr: string;
  selectedTeamId: string;
  selectedTeam: {
    id: string;
    name: string;
    slug: string;
    teamTypeBadge: string;
    governorate: string | null;
    officialRegNumber: string | null;
    isOfficiallyVerified: boolean;
  } | null;
  affiliatedTeams: Array<{ id: string; name: string }>;
  reportReferenceCode: string;
  generatedAtIso: string;
  kpis: {
    teamsIncludedCount: number;
    totalVerifiedHours: number;
    completedTasksCount: number;
    completedProjectsAndEventsCount: number;
    activeContributorsCount: number;
    onTimeRatePercent: number | null;
    auditEntriesCount: number;
  };
  teamsBreakdown: Array<{
    teamId: string;
    teamName: string;
    teamTypeBadge: string;
    governorate: string | null;
    verifiedHours: number;
    completedTasksCount: number;
    projectsAndEventsCount: number;
    activeContributorsCount: number;
  }>;
  completedItemsTotalCount?: number;
  completedItems: Array<{
    id: string;
    title: string;
    teamName: string;
    kindLabel: string;
    dateIso: string;
    hours: number | null;
    statusLabel: string;
  }>;
  topContributors: Array<{
    userId: string;
    name: string;
    customTitle: string | null;
    teamName: string;
    verifiedHours: number;
    completedTasksCount: number;
    pointsEarned: number;
  }>;
}

export async function getOversightMonthlyReportData(params?: {
  entityId?: string;
  month?: number;
  year?: number;
  teamId?: string;
}): Promise<{
  success: boolean;
  data: OversightReportPayload;
  error?: string;
}> {
  const now = new Date();
  const safeYear =
    params?.year && params.year >= 2024 && params.year <= 2035
      ? Math.trunc(params.year)
      : now.getUTCFullYear();
  const safeMonth =
    params?.month && params.month >= 1 && params.month <= 12
      ? Math.trunc(params.month)
      : now.getUTCMonth() + 1;
  const periodStart = new Date(Date.UTC(safeYear, safeMonth - 1, 1));
  const periodEnd = new Date(Date.UTC(safeYear, safeMonth, 1));
  const monthLabelAr = formatArabicMonthYear(safeMonth, safeYear);
  const generatedAtIso = now.toISOString();

  const emptyPayload: OversightReportPayload = {
    entity: null,
    entities: [],
    isMasterAdmin: false,
    supervisorTitle: null,
    month: safeMonth,
    year: safeYear,
    monthLabelAr,
    selectedTeamId: "ALL",
    selectedTeam: null,
    affiliatedTeams: [],
    reportReferenceCode: `OVS-${safeYear}${String(safeMonth).padStart(2, "0")}-EMPTY`,
    generatedAtIso,
    kpis: {
      teamsIncludedCount: 0,
      totalVerifiedHours: 0,
      completedTasksCount: 0,
      completedProjectsAndEventsCount: 0,
      activeContributorsCount: 0,
      onTimeRatePercent: null,
      auditEntriesCount: 0,
    },
    teamsBreakdown: [],
    completedItems: [],
    topContributors: [],
  };

  try {
    const ctx = await requireOversightSupervisor(params?.entityId);
    if (!ctx.entity) {
      return {
        success: true,
        data: {
          ...emptyPayload,
          entities: ctx.entities,
          isMasterAdmin: ctx.isMasterAdmin,
          supervisorTitle: ctx.supervisorTitle,
        },
      };
    }

    const affiliatedTeamsRaw = await prisma.team.findMany({
      where: { oversightEntityId: ctx.entity.id },
      select: {
        id: true,
        name: true,
        slug: true,
        teamType: true,
        governorate: true,
        officialRegNumber: true,
        isOfficiallyVerified: true,
      },
      orderBy: { name: "asc" },
    });

    const requestedTeamId = params?.teamId?.trim() || "ALL";
    const matchedTeam =
      requestedTeamId !== "ALL"
        ? affiliatedTeamsRaw.find((t) => t.id === requestedTeamId) || null
        : null;

    if (requestedTeamId !== "ALL" && !matchedTeam) {
      return {
        success: false,
        data: {
          ...emptyPayload,
          entity: ctx.entity,
          entities: ctx.entities,
          isMasterAdmin: ctx.isMasterAdmin,
          supervisorTitle: ctx.supervisorTitle,
          affiliatedTeams: affiliatedTeamsRaw.map((t) => ({
            id: t.id,
            name: t.name,
          })),
        },
        error: "الفريق المحدد غير مرتبط بهذه الجهة الرقابية.",
      };
    }

    const scopedTeams = matchedTeam ? [matchedTeam] : affiliatedTeamsRaw;
    const scopedTeamIds = scopedTeams.map((t) => t.id);

    if (scopedTeamIds.length === 0) {
      return {
        success: true,
        data: {
          ...emptyPayload,
          entity: ctx.entity,
          entities: ctx.entities,
          isMasterAdmin: ctx.isMasterAdmin,
          supervisorTitle: ctx.supervisorTitle,
        },
      };
    }

    // Batch queries into small groups (<= 3) to respect Hostinger MySQL connection_limit=5
    const [tasks, projects, initiatives] = await Promise.all([
      prisma.task.findMany({
        where: {
          status: TaskStatus.COMPLETED,
          teamId: { in: scopedTeamIds },
          completedAt: { gte: periodStart, lt: periodEnd },
        },
        select: {
          id: true,
          teamId: true,
          title: true,
          assignedToId: true,
          estimatedHours: true,
          actualHoursSpent: true,
          pointsAwarded: true,
          deadline: true,
          completedAt: true,
          updatedAt: true,
          assignedTo: {
            select: { id: true, name: true },
          },
          parentInitiative: {
            select: { id: true, title: true, teamId: true },
          },
          submissions: {
            where: { status: SubmissionStatus.APPROVED },
            select: {
              approvedHours: true,
              submittedHours: true,
              createdAt: true,
            },
            orderBy: { reviewedAt: "desc" },
            take: 1,
          },
        },
        orderBy: { completedAt: "desc" },
        take: 500,
      }),
      prisma.teamProject.findMany({
        where: {
          teamId: { in: scopedTeamIds },
          createdAt: { gte: periodStart, lt: periodEnd },
        },
        select: {
          id: true,
          teamId: true,
          title: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 200,
      }),
      prisma.initiative.findMany({
        where: {
          teamId: { in: scopedTeamIds },
          createdAt: { gte: periodStart, lt: periodEnd },
        },
        select: {
          id: true,
          teamId: true,
          title: true,
          status: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 200,
      }),
    ]);

    const auditEntriesCount = await prisma.auditLog.count({
      where: {
        teamId: { in: scopedTeamIds },
        createdAt: { gte: periodStart, lt: periodEnd },
      },
    });

    const teamMap = new Map(scopedTeams.map((t) => [t.id, t]));
    const memberTitleMap = new Map<string, string | null>();

    let totalVerifiedHours = 0;
    let deadlineTasksCount = 0;
    let onTimeTasksCount = 0;
    const distinctContributors = new Set<string>();

    const teamBreakdownMap = new Map<
      string,
      {
        verifiedHours: number;
        completedTasksCount: number;
        projectsAndEventsCount: number;
        contributors: Set<string>;
      }
    >();
    for (const t of scopedTeams) {
      teamBreakdownMap.set(t.id, {
        verifiedHours: 0,
        completedTasksCount: 0,
        projectsAndEventsCount: 0,
        contributors: new Set<string>(),
      });
    }

    const contributorAgg = new Map<
      string,
      {
        userId: string;
        name: string;
        customTitle: string | null;
        teamName: string;
        verifiedHours: number;
        completedTasksCount: number;
        pointsEarned: number;
      }
    >();

    const completedTaskItems: OversightReportPayload["completedItems"] = [];

    for (const task of tasks) {
      const owningTeamId = task.teamId || task.parentInitiative.teamId;
      const teamInfo = teamMap.get(owningTeamId);
      const sub = task.submissions[0];
      const hours =
        sub?.approvedHours ??
        sub?.submittedHours ??
        task.actualHoursSpent ??
        task.estimatedHours ??
        0;
      const doneAt = task.completedAt ?? task.updatedAt;

      totalVerifiedHours += hours;
      if (task.deadline) {
        deadlineTasksCount += 1;
        const submittedOrDoneAt = sub?.createdAt ?? doneAt;
        if (submittedOrDoneAt.getTime() <= task.deadline.getTime()) {
          onTimeTasksCount += 1;
        }
      }

      const tb = teamBreakdownMap.get(owningTeamId);
      if (tb) {
        tb.verifiedHours += hours;
        tb.completedTasksCount += 1;
        if (task.assignedToId) tb.contributors.add(task.assignedToId);
      }

      if (task.assignedToId) {
        distinctContributors.add(task.assignedToId);
        const contribKey = `${owningTeamId}:${task.assignedToId}`;
        const prev = contributorAgg.get(contribKey) ?? {
          userId: task.assignedToId,
          name: task.assignedTo?.name || "عضو مساهم",
          customTitle: memberTitleMap.get(contribKey) ?? null,
          teamName: teamInfo?.name || "فريق معتمد",
          verifiedHours: 0,
          completedTasksCount: 0,
          pointsEarned: 0,
        };
        prev.verifiedHours += hours;
        prev.completedTasksCount += 1;
        prev.pointsEarned += task.pointsAwarded ?? Math.round(hours * 100);
        contributorAgg.set(contribKey, prev);
      }

      completedTaskItems.push({
        id: `task-${task.id}`,
        title: task.title,
        teamName: teamInfo?.name || "فريق معتمد",
        kindLabel: "مهمة / مخرج معتمد",
        dateIso: doneAt.toISOString(),
        hours: Number(hours.toFixed(1)),
        statusLabel: "معتمد",
      });
    }

    const completedItems: OversightReportPayload["completedItems"] = [];

    for (const proj of projects) {
      const teamInfo = teamMap.get(proj.teamId);
      const tb = teamBreakdownMap.get(proj.teamId);
      if (tb) tb.projectsAndEventsCount += 1;
      completedItems.push({
        id: `proj-${proj.id}`,
        title: proj.title,
        teamName: teamInfo?.name || "فريق معتمد",
        kindLabel: "مشروع / ورشة",
        dateIso: proj.createdAt.toISOString(),
        hours: null,
        statusLabel: "منجز وموثق",
      });
    }

    for (const init of initiatives) {
      const teamInfo = teamMap.get(init.teamId);
      const tb = teamBreakdownMap.get(init.teamId);
      if (tb) tb.projectsAndEventsCount += 1;
      completedItems.push({
        id: `init-${init.id}`,
        title: init.title,
        teamName: teamInfo?.name || "فريق معتمد",
        kindLabel: "مبادرة / فعالية",
        dateIso: init.createdAt.toISOString(),
        hours: null,
        statusLabel:
          init.status === "COMPLETED"
            ? "مكتملة"
            : init.status === "ACTIVE"
            ? "نشطة"
            : "مدرجة",
      });
    }

    completedItems.push(...completedTaskItems);
    completedItems.sort(
      (a, b) => new Date(b.dateIso).getTime() - new Date(a.dateIso).getTime()
    );

    const teamsBreakdown = scopedTeams.map((team) => {
      const tb = teamBreakdownMap.get(team.id);
      return {
        teamId: team.id,
        teamName: team.name,
        teamTypeBadge: getTerminology(team.teamType).typeBadge,
        governorate: team.governorate,
        verifiedHours: Number((tb?.verifiedHours ?? 0).toFixed(1)),
        completedTasksCount: tb?.completedTasksCount ?? 0,
        projectsAndEventsCount: tb?.projectsAndEventsCount ?? 0,
        activeContributorsCount: tb?.contributors.size ?? 0,
      };
    });

    const topContributorsBase = Array.from(contributorAgg.values())
      .map((c) => ({
        ...c,
        verifiedHours: Number(c.verifiedHours.toFixed(1)),
      }))
      .sort((a, b) => {
        if (b.verifiedHours !== a.verifiedHours) {
          return b.verifiedHours - a.verifiedHours;
        }
        return b.pointsEarned - a.pointsEarned;
      })
      .slice(0, 15);

    const topContributorUserIds = Array.from(
      new Set(topContributorsBase.map((c) => c.userId))
    );
    if (topContributorUserIds.length > 0) {
      const topMembers = await prisma.teamMember.findMany({
        where: {
          teamId: { in: scopedTeamIds },
          userId: { in: topContributorUserIds },
        },
        select: {
          teamId: true,
          userId: true,
          customTitle: true,
        },
      });
      for (const m of topMembers) {
        memberTitleMap.set(`${m.teamId}:${m.userId}`, m.customTitle);
      }
    }

    const teamIdByName = new Map(scopedTeams.map((t) => [t.name, t.id]));
    const topContributors = topContributorsBase.map((c) => {
      const tId = teamIdByName.get(c.teamName);
      return {
        ...c,
        customTitle: tId ? (memberTitleMap.get(`${tId}:${c.userId}`) ?? null) : null,
      };
    });

    const refDigest = crypto
      .createHash("sha256")
      .update(
        `${ctx.entity.id}:${safeYear}:${safeMonth}:${
          matchedTeam?.id || "ALL"
        }:${tasks.length}:${totalVerifiedHours.toFixed(1)}`
      )
      .digest("hex")
      .slice(0, 8)
      .toUpperCase();

    return {
      success: true,
      data: {
        entity: ctx.entity,
        entities: ctx.entities,
        isMasterAdmin: ctx.isMasterAdmin,
        supervisorTitle: ctx.supervisorTitle,
        month: safeMonth,
        year: safeYear,
        monthLabelAr,
        selectedTeamId: matchedTeam ? matchedTeam.id : "ALL",
        selectedTeam: matchedTeam
          ? {
              id: matchedTeam.id,
              name: matchedTeam.name,
              slug: matchedTeam.slug,
              teamTypeBadge: getTerminology(matchedTeam.teamType).typeBadge,
              governorate: matchedTeam.governorate,
              officialRegNumber: matchedTeam.officialRegNumber,
              isOfficiallyVerified: matchedTeam.isOfficiallyVerified,
            }
          : null,
        affiliatedTeams: affiliatedTeamsRaw.map((t) => ({
          id: t.id,
          name: t.name,
        })),
        reportReferenceCode: `OVS-${safeYear}${String(safeMonth).padStart(
          2,
          "0"
        )}-${refDigest}`,
        generatedAtIso,
        kpis: {
          teamsIncludedCount: scopedTeams.length,
          totalVerifiedHours: Number(totalVerifiedHours.toFixed(1)),
          completedTasksCount: tasks.length,
          completedProjectsAndEventsCount: projects.length + initiatives.length,
          activeContributorsCount: distinctContributors.size,
          onTimeRatePercent:
            deadlineTasksCount > 0
              ? Math.round((onTimeTasksCount / deadlineTasksCount) * 100)
              : tasks.length > 0
              ? 100
              : null,
          auditEntriesCount,
        },
        teamsBreakdown,
        completedItemsTotalCount: completedItems.length,
        completedItems: completedItems.slice(0, 150),
        topContributors,
      },
    };
  } catch (error) {
    console.error("[getOversightMonthlyReportData Error]", error);
    return {
      success: false,
      data: emptyPayload,
      error: formatActionError(error, "تعذر إعداد التقرير الشهري الرسمي."),
    };
  }
}
