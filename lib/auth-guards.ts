import { cache } from "react";
import { getServerSession } from "next-auth";
import type { Session } from "next-auth";
import { GlobalRole, TeamRole } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  ALL_TEAM_PERMISSIONS,
  getEffectiveTeamPermissions,
  getPermissionLabelAr,
  isAdminTeamRole,
  type TeamPermissionKey,
  type TeamPermissions,
} from "@/lib/team-permissions";

export type AuthGuardErrorCode = "UNAUTHORIZED" | "FORBIDDEN" | "NO_ACTIVE_TEAM";

export class AuthGuardError extends Error {
  readonly code: AuthGuardErrorCode;
  readonly statusCode: number;

  constructor(message: string, code: AuthGuardErrorCode, statusCode: number) {
    super(message);
    this.name = "AuthGuardError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

export function isAuthGuardError(error: unknown): error is AuthGuardError {
  return error instanceof AuthGuardError;
}

export interface SessionContext {
  session: Session;
  user: Session["user"];
  userId: string;
  globalRole: GlobalRole;
  activeTeamId: string | null;
  activeTeamRole: TeamRole | null;
}

export interface TeamMembershipContext extends SessionContext {
  teamId: string;
  team: {
    id: string;
    name: string;
    slug: string;
    logoUrl: string | null;
    teamType: string;
  };
  membership: {
    id: string;
    teamId: string;
    userId: string;
    role: TeamRole;
    customTitle: string | null;
    academicRole: string;
    departmentId: string | null;
    permissions: TeamPermissions;
  } | null;
  role: TeamRole;
  isMasterAdmin: boolean;
  isTeamOwner: boolean;
  isTeamAdmin: boolean;
  permissions: TeamPermissions;
}

/**
 * Ensures the request has a valid authenticated NextAuth session.
 */
export async function requireSession(): Promise<SessionContext> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new AuthGuardError("يرجى تسجيل الدخول للمتابعة.", "UNAUTHORIZED", 401);
  }

  return {
    session,
    user: session.user,
    userId: session.user.id,
    globalRole: session.user.globalRole,
    activeTeamId: session.user.activeTeamId ?? null,
    activeTeamRole: session.user.activeTeamRole ?? null,
  };
}

/**
 * Ensures the authenticated user is a verified active member of the target team
 * (or a verified MASTER_ADMIN accessing an existing team).
 */
export async function requireTeamMember(teamId?: string): Promise<TeamMembershipContext> {
  const auth = await requireSession();

  const dbUser = await prisma.user.findUnique({
    where: { id: auth.userId },
    select: { id: true, globalRole: true },
  });

  if (!dbUser) {
    throw new AuthGuardError("حساب المستخدم غير موجود.", "UNAUTHORIZED", 401);
  }

  if (dbUser.globalRole === GlobalRole.OFFICIAL_SUPERVISOR) {
    throw new AuthGuardError(
      "حسابات المشرفين الرسميين مخصصة للرقابة والقراءة فقط ولا يمكنها تعديل أو إدارة بيانات الفرق.",
      "FORBIDDEN",
      403
    );
  }

  const isMasterAdmin = dbUser.globalRole === GlobalRole.MASTER_ADMIN;
  let resolvedTeamId = teamId || auth.activeTeamId || null;

  if (!resolvedTeamId) {
    const firstMembership = await prisma.teamMember.findFirst({
      where: { userId: auth.userId },
      orderBy: { joinedAt: "asc" },
      select: { teamId: true },
    });

    if (firstMembership) {
      resolvedTeamId = firstMembership.teamId;
    } else if (isMasterAdmin) {
      const firstTeam = await prisma.team.findFirst({
        orderBy: { createdAt: "asc" },
        select: { id: true },
      });
      resolvedTeamId = firstTeam?.id ?? null;
    }
  }

  if (!resolvedTeamId) {
    throw new AuthGuardError("لم يتم العثور على فريق نشط مرتبط بحسابك.", "NO_ACTIVE_TEAM", 403);
  }

  const membership = await prisma.teamMember.findUnique({
    where: {
      teamId_userId: {
        teamId: resolvedTeamId,
        userId: auth.userId,
      },
    },
    include: {
      team: {
        select: {
          id: true,
          name: true,
          slug: true,
          logoUrl: true,
          teamType: true,
        },
      },
    },
  });

  if (membership) {
    const permissions = getEffectiveTeamPermissions(
      membership.role,
      isMasterAdmin,
      membership.permissions
    );
    const isTeamOwner =
      isMasterAdmin || membership.role === TeamRole.TEAM_OWNER;

    return {
      ...auth,
      globalRole: dbUser.globalRole,
      teamId: membership.teamId,
      team: membership.team,
      membership: {
        id: membership.id,
        teamId: membership.teamId,
        userId: membership.userId,
        role: membership.role,
        customTitle: membership.customTitle,
        academicRole: membership.academicRole,
        departmentId: membership.departmentId,
        permissions,
      },
      role: membership.role,
      isMasterAdmin,
      isTeamOwner,
      isTeamAdmin: isMasterAdmin || isAdminTeamRole(membership.role),
      permissions,
    };
  }

  if (isMasterAdmin) {
    const team = await prisma.team.findUnique({
      where: { id: resolvedTeamId },
      select: {
        id: true,
        name: true,
        slug: true,
        logoUrl: true,
        teamType: true,
      },
    });

    if (!team) {
      throw new AuthGuardError("الفريق المطلوب غير موجود.", "NO_ACTIVE_TEAM", 404);
    }

    return {
      ...auth,
      globalRole: dbUser.globalRole,
      teamId: team.id,
      team,
      membership: null,
      role: TeamRole.TEAM_OWNER,
      isMasterAdmin: true,
      isTeamOwner: true,
      isTeamAdmin: true,
      permissions: { ...ALL_TEAM_PERMISSIONS },
    };
  }

  throw new AuthGuardError("ليس لديك صلاحية الوصول إلى بيانات هذا الفريق.", "FORBIDDEN", 403);
}

/**
 * Ensures the authenticated user is a TEAM_OWNER or TEAM_ADMIN of the target team (or MASTER_ADMIN).
 */
export async function requireTeamAdmin(teamId?: string): Promise<TeamMembershipContext> {
  const ctx = await requireTeamMember(teamId);

  if (ctx.globalRole === GlobalRole.OFFICIAL_SUPERVISOR) {
    throw new AuthGuardError(
      "حسابات المشرفين الرسميين مخصصة للرقابة والقراءة فقط ولا يمكنها تعديل بيانات الفرق.",
      "FORBIDDEN",
      403
    );
  }

  if (!ctx.isTeamAdmin) {
    throw new AuthGuardError(
      "صلاحية إدارة الفريق مطلوبة لتنفيذ هذا الإجراء.",
      "FORBIDDEN",
      403
    );
  }

  return ctx;
}

/**
 * Ensures the authenticated user has a specific granular team permission.
 * Always passes for MASTER_ADMIN and TEAM_OWNER; checks TeamMember.permissions[permission] === true for TEAM_ADMIN.
 */
export async function requireTeamPermission(
  permission: TeamPermissionKey,
  teamId?: string
): Promise<TeamMembershipContext> {
  const ctx = await requireTeamMember(teamId);

  if (ctx.globalRole === GlobalRole.OFFICIAL_SUPERVISOR) {
    throw new AuthGuardError(
      "حسابات المشرفين الرسميين مخصصة للرقابة والقراءة فقط ولا يمكنها تعديل بيانات الفرق.",
      "FORBIDDEN",
      403
    );
  }

  if (ctx.isMasterAdmin || ctx.role === TeamRole.TEAM_OWNER) {
    return ctx;
  }

  if (ctx.role === TeamRole.TEAM_ADMIN && ctx.permissions[permission] === true) {
    return ctx;
  }

  throw new AuthGuardError(
    `لا تملك صلاحية «${getPermissionLabelAr(permission)}» لتنفيذ هذا الإجراء.`,
    "FORBIDDEN",
    403
  );
}

/**
 * Ensures the authenticated user is a verified MASTER_ADMIN in the database.
 */
export async function requireMasterAdmin(): Promise<SessionContext> {
  const auth = await requireSession();

  const dbUser = await prisma.user.findUnique({
    where: { id: auth.userId },
    select: { globalRole: true },
  });

  if (!dbUser || dbUser.globalRole !== GlobalRole.MASTER_ADMIN) {
    throw new AuthGuardError(
      "صلاحية مدير النظام العام مطلوبة للوصول إلى هذا المورد.",
      "FORBIDDEN",
      403
    );
  }

  return {
    ...auth,
    globalRole: dbUser.globalRole,
  };
}

export interface OversightEntitySummary {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  description: string | null;
}

export interface OversightSupervisorContext extends SessionContext {
  isMasterAdmin: boolean;
  entity: OversightEntitySummary | null;
  entities: OversightEntitySummary[];
  supervisorTitle: string | null;
}

/**
 * Ensures the authenticated user is a verified OFFICIAL_SUPERVISOR linked to an
 * OversightEntity (or a MASTER_ADMIN). Strictly read-only portal context.
 */
export const requireOversightSupervisor = cache(async function requireOversightSupervisor(
  requestedEntityId?: string
): Promise<OversightSupervisorContext> {
  const auth = await requireSession();

  const dbUser = await prisma.user.findUnique({
    where: { id: auth.userId },
    select: { id: true, globalRole: true },
  });

  if (!dbUser) {
    throw new AuthGuardError("حساب المستخدم غير موجود.", "UNAUTHORIZED", 401);
  }

  if (dbUser.globalRole === GlobalRole.MASTER_ADMIN) {
    const entities = await prisma.oversightEntity.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        logoUrl: true,
        description: true,
      },
      orderBy: { name: "asc" },
    });

    const selected = requestedEntityId
      ? entities.find((e) => e.id === requestedEntityId) || null
      : entities[0] || null;

    if (requestedEntityId && !selected) {
      throw new AuthGuardError("الجهة الرقابية المطلوبة غير موجودة.", "FORBIDDEN", 404);
    }

    return {
      ...auth,
      globalRole: dbUser.globalRole,
      isMasterAdmin: true,
      entity: selected,
      entities,
      supervisorTitle: "مدير النظام العام",
    };
  }

  if (dbUser.globalRole === GlobalRole.OFFICIAL_SUPERVISOR) {
    const memberships = await prisma.oversightSupervisor.findMany({
      where: { userId: auth.userId },
      include: {
        entity: {
          select: {
            id: true,
            name: true,
            slug: true,
            logoUrl: true,
            description: true,
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    if (memberships.length === 0) {
      throw new AuthGuardError(
        "لا توجد جهة راعية مرتبطة بحسابك حالياً.",
        "FORBIDDEN",
        403
      );
    }

    const entities = memberships.map((m) => m.entity);
    const matched = requestedEntityId
      ? memberships.find((m) => m.entityId === requestedEntityId) || null
      : memberships[0];

    if (!matched) {
      throw new AuthGuardError(
        "لا تملك صلاحية الاطلاع على بيانات هذه الجهة.",
        "FORBIDDEN",
        403
      );
    }

    return {
      ...auth,
      globalRole: dbUser.globalRole,
      isMasterAdmin: false,
      entity: matched.entity,
      entities,
      supervisorTitle: matched.jobTitle || "مشرف رقابي معتمد",
    };
  }

  throw new AuthGuardError(
    "صلاحية المشرف الرسمي أو مدير النظام مطلوبة للوصول إلى بوابة الرقابة.",
    "FORBIDDEN",
    403
  );
});
