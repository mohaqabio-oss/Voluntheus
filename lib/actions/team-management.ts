"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { GlobalRole, Prisma, TeamRole } from "@prisma/client";
import { z } from "zod";
import {
  isAuthGuardError,
  requireTeamMember,
  requireTeamPermission,
} from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { getTeamCacheTag, getUserCacheTag } from "@/lib/server/public-cache";
import {
  getEffectiveTeamPermissions,
  parseTeamPermissions,
  TEAM_PERMISSION_KEYS,
  type TeamPermissions,
} from "@/lib/team-permissions";
import { dispatchTelegramAlert } from "@/lib/telegram";

const idSchema = z.string().trim().min(1, "المعرف مطلوب.");
const academicRoleSchema = z.enum(["MEMBER", "ADVISOR", "LEAD"]);

const promoteMemberSchema = z.object({
  teamMemberId: idSchema,
  newRole: z.enum(TeamRole),
  newAcademicRole: academicRoleSchema.optional(),
});

const permissionsInputSchema = z.object({
  canCreateTasks: z.boolean().optional(),
  canReviewTasks: z.boolean().optional(),
  canManageMembers: z.boolean().optional(),
  canManageRoles: z.boolean().optional(),
  canAssignTitles: z.boolean().optional(),
  canManageProjects: z.boolean().optional(),
  canManageSettings: z.boolean().optional(),
  canManageCollaborations: z.boolean().optional(),
});

const updateMemberDetailsSchema = z.object({
  teamMemberId: idSchema,
  role: z.enum(TeamRole).optional(),
  permissions: permissionsInputSchema.optional(),
  academicRole: academicRoleSchema.optional(),
  customTitle: z.string().trim().max(80, "الحد الأقصى للقب 80 حرفاً.").nullable().optional(),
  departmentId: z.string().trim().min(1).nullable().optional(),
});

const addMemberSchema = z.object({
  teamId: idSchema,
  email: z.string().trim().email("يرجى إدخال بريد إلكتروني صالح.").max(200),
  role: z.enum(TeamRole).default(TeamRole.VOLUNTEER),
  academicRole: academicRoleSchema.default("MEMBER"),
  customTitle: z.string().trim().max(80, "الحد الأقصى للقب 80 حرفاً.").optional(),
  departmentId: z.string().trim().min(1).nullable().optional(),
});

function formatActionError(error: unknown, fallback: string): string {
  if (isAuthGuardError(error)) return error.message;
  return fallback;
}

export interface RosterMemberItem {
  id: string;
  teamId: string;
  userId: string;
  role: TeamRole;
  permissions: TeamPermissions;
  academicRole: string;
  customTitle: string | null;
  departmentId: string | null;
  department: {
    id: string;
    name: string;
  } | null;
  team?: {
    id: string;
    name: string;
    slug?: string;
    teamType: string;
    advisorEmail?: string | null;
    isAdvisorVerified?: boolean;
  } | null;
  user: {
    id: string;
    name: string | null;
    email: string;
    avatarUrl: string | null;
    totalVerifiedHours: number;
    skills: any;
    busyUntil?: Date | string | null;
    busyReason?: string | null;
    currentStreak: number;
    maxStreak: number;
    timelySubmissions: number;
    fastestCompletionTime: number | null;
    memberOfMonthCount: number;
    xp: number;
    badges: string | null;
    activeOrganizationTitle?: string | null;
  };
  joinedAt: Date;
}

export async function getTeamRoster(
  teamId: string,
  options?: { take?: number; skip?: number }
): Promise<{
  success: boolean;
  data: RosterMemberItem[];
  error?: string;
}> {
  try {
    const teamCtx = await requireTeamMember(teamId);

    const members = await prisma.teamMember.findMany({
      where: { teamId: teamCtx.teamId },
      take: Math.min(Math.max(options?.take ?? 50, 1), 100),
      skip: Math.max(options?.skip ?? 0, 0),
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
            totalVerifiedHours: true,
            skills: true,
            busyUntil: true,
            busyReason: true,
            currentStreak: true,
            maxStreak: true,
            timelySubmissions: true,
            fastestCompletionTime: true,
            memberOfMonthCount: true,
            xp: true,
            badges: true,
            activeOrganizationTitle: true,
          },
        },
        department: true,
        team: {
          select: {
            id: true,
            name: true,
            slug: true,
            teamType: true,
            advisorEmail: true,
            isAdvisorVerified: true,
          },
        },
      },
      orderBy: { joinedAt: "asc" },
    });

    return {
      success: true,
      data: members.map((m) => ({
        ...m,
        permissions: getEffectiveTeamPermissions(m.role, false, m.permissions),
      })) as unknown as RosterMemberItem[],
    };
  } catch (error: any) {
    console.error("[getTeamRoster Error]", error);
    return {
      success: false,
      data: [],
      error: formatActionError(error, "تعذر جلب قائمة أعضاء الفريق."),
    };
  }
}

export async function promoteTeamMemberRole(
  teamMemberId: string,
  newRole: TeamRole,
  newAcademicRole?: string
) {
  try {
    const parsed = promoteMemberSchema.safeParse({
      teamMemberId,
      newRole,
      newAcademicRole: newAcademicRole || undefined,
    });

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات تحديث الرتبة غير صالحة.",
      };
    }

    const targetMember = await prisma.teamMember.findUnique({
      where: { id: parsed.data.teamMemberId },
      select: {
        id: true,
        teamId: true,
        role: true,
        academicRole: true,
        team: { select: { slug: true } },
        user: { select: { name: true, email: true, portfolioSlug: true } },
      },
    });

    if (!targetMember) {
      return { success: false, error: "العضو المحدد غير موجود." };
    }

    await requireTeamPermission("canManageRoles", targetMember.teamId);

    if (
      targetMember.role === TeamRole.TEAM_OWNER &&
      parsed.data.newRole !== TeamRole.TEAM_OWNER
    ) {
      return {
        success: false,
        error: "لا يمكن تخفيض رتبة مالك الفريق.",
      };
    }

    if (
      parsed.data.newRole === TeamRole.TEAM_OWNER &&
      targetMember.role !== TeamRole.TEAM_OWNER
    ) {
      return {
        success: false,
        error: "لا يمكن تعيين رتبة مالك الفريق يدوياً.",
      };
    }

    const updated = await prisma.teamMember.update({
      where: { id: parsed.data.teamMemberId },
      data: {
        role: parsed.data.newRole,
        ...(parsed.data.newRole === TeamRole.VOLUNTEER
          ? { permissions: Prisma.JsonNull }
          : {}),
        ...(parsed.data.newAcademicRole ? { academicRole: parsed.data.newAcademicRole } : {}),
      },
      include: {
        department: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    revalidatePath("/dashboard/members");
    revalidatePath("/dashboard/team");
    revalidatePath("/dashboard");
    if (targetMember.team.slug) {
      revalidateTag(getTeamCacheTag(targetMember.team.slug), { expire: 0 });
      revalidatePath(`/teams/${targetMember.team.slug}`);
    }
    if (targetMember.user.portfolioSlug) {
      revalidateTag(getUserCacheTag(targetMember.user.portfolioSlug), { expire: 0 });
      revalidatePath(`/p/${targetMember.user.portfolioSlug}`);
    }

    return {
      success: true,
      data: updated,
      message: `تم تحديث رتبة العضو ${updated.user.name || updated.user.email} بنجاح.`,
    };
  } catch (error: any) {
    console.error("[promoteTeamMemberRole Error]", error);
    return { success: false, error: formatActionError(error, "تعذر تحديث رتبة العضو.") };
  }
}

export async function updateTeamMemberDetails(
  teamMemberId: string,
  data: {
    role?: TeamRole;
    permissions?: Partial<TeamPermissions>;
    academicRole?: string;
    customTitle?: string | null;
    departmentId?: string | null;
  }
) {
  try {
    const parsed = updateMemberDetailsSchema.safeParse({
      teamMemberId,
      role: data.role,
      permissions: data.permissions,
      academicRole: data.academicRole || undefined,
      customTitle: data.customTitle,
      departmentId: data.departmentId === "" ? null : data.departmentId,
    });

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات تحديث العضو غير صالحة.",
      };
    }

    const targetMember = await prisma.teamMember.findUnique({
      where: { id: parsed.data.teamMemberId },
      select: {
        id: true,
        teamId: true,
        role: true,
        permissions: true,
        customTitle: true,
        departmentId: true,
        academicRole: true,
        team: { select: { slug: true } },
        user: { select: { portfolioSlug: true } },
      },
    });

    if (!targetMember) {
      return { success: false, error: "العضو غير موجود." };
    }

    const wantsRoleOrPermChange =
      parsed.data.role !== undefined || parsed.data.permissions !== undefined;
    const wantsTitleChange =
      parsed.data.customTitle !== undefined &&
      (parsed.data.customTitle || null) !== (targetMember.customTitle || null);
    const wantsDeptOrAcademicChange =
      parsed.data.departmentId !== undefined ||
      parsed.data.academicRole !== undefined;

    let callerCtx = await requireTeamMember(targetMember.teamId);

    if (wantsRoleOrPermChange) {
      const actuallyChangesRole =
        parsed.data.role !== undefined && parsed.data.role !== targetMember.role;
      const actuallyChangesPerms = parsed.data.permissions !== undefined;
      if (actuallyChangesRole || actuallyChangesPerms) {
        callerCtx = await requireTeamPermission("canManageRoles", targetMember.teamId);
      }
    }

    if (wantsTitleChange) {
      callerCtx = await requireTeamPermission("canAssignTitles", targetMember.teamId);
    }

    if (wantsDeptOrAcademicChange) {
      callerCtx = await requireTeamPermission("canManageMembers", targetMember.teamId);
    }

    if (
      !wantsRoleOrPermChange &&
      !wantsTitleChange &&
      !wantsDeptOrAcademicChange
    ) {
      callerCtx = await requireTeamPermission("canManageMembers", targetMember.teamId);
    }

    if (
      targetMember.role === TeamRole.TEAM_OWNER &&
      parsed.data.role !== undefined &&
      parsed.data.role !== TeamRole.TEAM_OWNER
    ) {
      return {
        success: false,
        error: "لا يمكن تغيير أو تخفيض رتبة مالك الفريق.",
      };
    }

    if (
      parsed.data.role === TeamRole.TEAM_OWNER &&
      targetMember.role !== TeamRole.TEAM_OWNER
    ) {
      return {
        success: false,
        error: "لا يمكن تعيين رتبة مالك الفريق يدوياً.",
      };
    }

    const effectiveNextRole = parsed.data.role ?? targetMember.role;

    let nextPermissionsUpdate: Prisma.InputJsonValue | typeof Prisma.JsonNull | undefined =
      undefined;

    if (targetMember.role === TeamRole.TEAM_OWNER) {
      nextPermissionsUpdate = Prisma.JsonNull;
    } else if (effectiveNextRole === TeamRole.VOLUNTEER) {
      nextPermissionsUpdate = Prisma.JsonNull;
    } else if (parsed.data.permissions !== undefined) {
      const merged = parseTeamPermissions({
        ...parseTeamPermissions(targetMember.permissions),
        ...parsed.data.permissions,
      });

      if (!callerCtx.isMasterAdmin && !callerCtx.isTeamOwner) {
        for (const key of TEAM_PERMISSION_KEYS) {
          if (merged[key] === true && callerCtx.permissions[key] !== true) {
            return {
              success: false,
              error: "لا يمكنك منح صلاحية لا تملكها في حسابك.",
            };
          }
        }
      }

      nextPermissionsUpdate = merged as unknown as Prisma.InputJsonValue;
    }

    // Ensure department belongs to the same team to prevent cross-tenant assignment
    if (parsed.data.departmentId) {
      const dept = await prisma.teamDepartment.findFirst({
        where: { id: parsed.data.departmentId, teamId: callerCtx.teamId },
        select: { id: true },
      });
      if (!dept) {
        return { success: false, error: "القسم المحدد لا يتبع هذا الفريق." };
      }
    }

    const updated = await prisma.teamMember.update({
      where: { id: parsed.data.teamMemberId },
      data: {
        ...(parsed.data.role && targetMember.role !== TeamRole.TEAM_OWNER
          ? { role: parsed.data.role }
          : {}),
        ...(nextPermissionsUpdate !== undefined
          ? { permissions: nextPermissionsUpdate }
          : {}),
        ...(parsed.data.academicRole
          ? { academicRole: parsed.data.academicRole }
          : {}),
        customTitle:
          parsed.data.customTitle !== undefined
            ? parsed.data.customTitle || null
            : undefined,
        departmentId:
          parsed.data.departmentId !== undefined
            ? parsed.data.departmentId || null
            : undefined,
      },
      include: {
        department: true,
      },
    });

    revalidatePath("/dashboard/members");
    revalidatePath("/dashboard/team");
    revalidatePath("/dashboard/departments");
    revalidatePath("/dashboard");
    if (targetMember.team.slug) {
      revalidateTag(getTeamCacheTag(targetMember.team.slug), { expire: 0 });
      revalidatePath(`/teams/${targetMember.team.slug}`);
    }
    if (targetMember.user.portfolioSlug) {
      revalidateTag(getUserCacheTag(targetMember.user.portfolioSlug), {
        expire: 0,
      });
      revalidatePath(`/p/${targetMember.user.portfolioSlug}`);
    }

    return { success: true, data: updated };
  } catch (error: any) {
    console.error("[updateTeamMemberDetails Error]", error);
    return {
      success: false,
      error: formatActionError(error, "تعذر تحديث بيانات العضو."),
    };
  }
}

export async function addMemberToTeam(input: {
  teamId: string;
  email: string;
  role?: TeamRole;
  academicRole?: string;
  customTitle?: string;
  departmentId?: string | null;
}) {
  try {
    const parsed = addMemberSchema.safeParse({
      teamId: input.teamId,
      email: input.email,
      role: input.role ?? TeamRole.VOLUNTEER,
      academicRole: input.academicRole || "MEMBER",
      customTitle: input.customTitle,
      departmentId: input.departmentId === "" ? null : input.departmentId,
    });

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات إضافة العضو غير صالحة.",
      };
    }

    if (parsed.data.role === TeamRole.TEAM_OWNER) {
      return {
        success: false,
        error: "لا يمكن إضافة عضو برتبة مالك الفريق يدوياً.",
      };
    }

    const adminCtx = await requireTeamPermission(
      "canManageMembers",
      parsed.data.teamId
    );

    if (parsed.data.role === TeamRole.TEAM_ADMIN) {
      await requireTeamPermission("canManageRoles", adminCtx.teamId);
    }

    if (parsed.data.customTitle?.trim()) {
      await requireTeamPermission("canAssignTitles", adminCtx.teamId);
    }

    if (parsed.data.departmentId) {
      const dept = await prisma.teamDepartment.findFirst({
        where: { id: parsed.data.departmentId, teamId: adminCtx.teamId },
        select: { id: true },
      });
      if (!dept) {
        return { success: false, error: "القسم المحدد لا يتبع هذا الفريق." };
      }
    }

    const email = parsed.data.email.toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        globalRole: true,
      },
    });

    if (!user) {
      return {
        success: false,
        error: `لم يتم العثور على حساب مسجل بالبريد "${email}". يرجى تسجيل الحساب أولاً.`,
      };
    }

    if (user.globalRole === GlobalRole.OFFICIAL_SUPERVISOR) {
      return {
        success: false,
        error: "لا يمكن إضافة حساب مشرف رسمي كعضو في فريق.",
      };
    }

    const existingMembership = await prisma.teamMember.findUnique({
      where: {
        teamId_userId: {
          teamId: adminCtx.teamId,
          userId: user.id,
        },
      },
    });

    if (existingMembership) {
      return { success: false, error: "هذا المستخدم مسجل بالفعل ضمن أعضاء الفريق." };
    }

    const membership = await prisma.teamMember.create({
      data: {
        teamId: adminCtx.teamId,
        userId: user.id,
        role: parsed.data.role,
        academicRole: parsed.data.academicRole,
        customTitle: parsed.data.customTitle || null,
        departmentId: parsed.data.departmentId || null,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
            globalRole: true,
            headline: true,
          },
        },
        department: true,
        team: true,
      },
    });

    await dispatchTelegramAlert({
      userId: user.id,
      eventType: "VOLUNTEER_ACCEPTED",
      payload: {
        teamName: membership.team?.name || "فريقك",
        volunteerName: user.name || user.email,
      },
    });

    revalidatePath("/dashboard/members");
    revalidatePath("/dashboard/team");
    revalidatePath("/dashboard/departments");

    return { success: true, data: membership };
  } catch (error: any) {
    console.error("[addMemberToTeam Error]", error);
    return { success: false, error: formatActionError(error, "تعذر إضافة العضو إلى الفريق.") };
  }
}

export async function removeTeamMember(teamMemberId: string) {
  try {
    const parsedId = idSchema.safeParse(teamMemberId);
    if (!parsedId.success) {
      return { success: false, error: "معرف العضو غير صالح." };
    }

    const member = await prisma.teamMember.findUnique({
      where: { id: parsedId.data },
      include: {
        team: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!member) {
      return { success: false, error: "عضو الفريق غير موجود." };
    }

    await requireTeamPermission("canManageMembers", member.teamId);

    if (member.role === TeamRole.TEAM_OWNER) {
      return { success: false, error: "لا يمكن إزالة مالك الفريق." };
    }

    await prisma.teamMember.delete({
      where: { id: parsedId.data },
    });

    await dispatchTelegramAlert({
      userId: member.userId,
      eventType: "VOLUNTEER_REJECTED",
      payload: {
        teamName: member.team.name,
      },
    });

    revalidatePath("/dashboard/members");
    revalidatePath("/dashboard/team");
    revalidatePath("/dashboard/departments");

    return { success: true };
  } catch (error: any) {
    console.error("[removeTeamMember Error]", error);
    return { success: false, error: formatActionError(error, "تعذر إزالة العضو من الفريق.") };
  }
}
