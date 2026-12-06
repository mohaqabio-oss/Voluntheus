import { getServerSession } from "next-auth";
import type { Session } from "next-auth";
import { GlobalRole, TeamRole } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
  } | null;
  role: TeamRole;
  isMasterAdmin: boolean;
  isTeamAdmin: boolean;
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
      },
      role: membership.role,
      isMasterAdmin,
      isTeamAdmin: isMasterAdmin || membership.role === TeamRole.TEAM_ADMIN,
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
      role: TeamRole.TEAM_ADMIN,
      isMasterAdmin: true,
      isTeamAdmin: true,
    };
  }

  throw new AuthGuardError("ليس لديك صلاحية الوصول إلى بيانات هذا الفريق.", "FORBIDDEN", 403);
}

/**
 * Ensures the authenticated user is a TEAM_ADMIN of the target team (or MASTER_ADMIN).
 */
export async function requireTeamAdmin(teamId?: string): Promise<TeamMembershipContext> {
  const ctx = await requireTeamMember(teamId);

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
