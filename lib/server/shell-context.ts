import { cache } from "react";
import { getServerSession } from "next-auth";
import { GlobalRole, TeamRole } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { InitialShellContext, RoleView } from "@/components/layout/nav-config";

export const loadShellContext = cache(async function loadShellContext(): Promise<{
  authenticated: boolean;
  hasTeamAccess: boolean;
  isOfficialSupervisor: boolean;
  context: InitialShellContext | null;
}> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return {
      authenticated: false,
      hasTeamAccess: false,
      isOfficialSupervisor: false,
      context: null,
    };
  }

  const [dbUser, memberships] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        globalRole: true,
        telegramChatId: true,
        telegramUsername: true,
        portfolioSlug: true,
        xp: true,
        totalVerifiedHours: true,
        busyUntil: true,
        busyReason: true,
      },
    }),
    prisma.teamMember.findMany({
      where: { userId: session.user.id },
      include: {
        team: {
          select: {
            id: true,
            name: true,
            slug: true,
            logoUrl: true,
            isVerified: true,
          },
        },
      },
      orderBy: { joinedAt: "asc" },
    }),
  ]);

  if (!dbUser) {
    return {
      authenticated: false,
      hasTeamAccess: false,
      isOfficialSupervisor: false,
      context: null,
    };
  }

  const isMasterAdmin = dbUser.globalRole === GlobalRole.MASTER_ADMIN;
  const isOfficialSupervisor = dbUser.globalRole === GlobalRole.OFFICIAL_SUPERVISOR;

  if (isOfficialSupervisor) {
    return {
      authenticated: true,
      hasTeamAccess: false,
      isOfficialSupervisor: true,
      context: null,
    };
  }

  if (!isMasterAdmin && memberships.length === 0) {
    return {
      authenticated: true,
      hasTeamAccess: false,
      isOfficialSupervisor: false,
      context: {
        role: "VOLUNTEER",
        user: {
          ...dbUser,
          busyUntil: dbUser.busyUntil ? dbUser.busyUntil.toISOString() : null,
        },
        activeTeam: null,
        teams: [],
      },
    };
  }

  const teams = isMasterAdmin
    ? await prisma.team.findMany({
        select: {
          id: true,
          name: true,
          slug: true,
          logoUrl: true,
          isVerified: true,
        },
        orderBy: { name: "asc" },
      })
    : memberships.map((m) => m.team);

  const requestedTeamId = session.user.activeTeamId;
  const activeMembership =
    memberships.find((m) => m.teamId === requestedTeamId) || memberships[0] || null;
  const activeTeam =
    teams.find((t) => t.id === requestedTeamId) || activeMembership?.team || teams[0] || null;

  let role: RoleView = "VOLUNTEER";
  if (isMasterAdmin) {
    role = "MASTER_ADMIN";
  } else if (
    activeMembership?.role === TeamRole.TEAM_OWNER ||
    activeMembership?.role === TeamRole.TEAM_ADMIN
  ) {
    role = "TEAM_ADMIN";
  }

  return {
    authenticated: true,
    hasTeamAccess: true,
    isOfficialSupervisor: false,
    context: {
      role,
      user: {
        ...dbUser,
        busyUntil: dbUser.busyUntil ? dbUser.busyUntil.toISOString() : null,
      },
      activeTeam,
      teams,
    },
  };
});
