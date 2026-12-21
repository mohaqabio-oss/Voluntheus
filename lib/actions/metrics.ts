"use server";

import { DisputeStatus, SubmissionStatus, TaskStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  isAuthGuardError,
  requireMasterAdmin,
  requireSession,
  requireTeamAdmin,
} from "@/lib/auth-guards";

export async function getMasterAdminMetrics() {
  try {
    await requireMasterAdmin();

    // Batch into groups of 3 to respect Hostinger MySQL connection_limit=5
    const [totalTeams, totalUsers, openDisputes] = await Promise.all([
      prisma.team.count(),
      prisma.user.count(),
      prisma.taskSubmission.count({
        where: {
          OR: [
            { status: SubmissionStatus.DISPUTED },
            { disputeStatus: DisputeStatus.OPEN },
          ],
        },
      }),
    ]);

    const [telegramLinkedCount, teams, usersAggregate] = await Promise.all([
      prisma.user.count({
        where: { telegramChatId: { not: null } },
      }),
      prisma.team.findMany({
        include: {
          _count: {
            select: { members: true, initiatives: true },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      prisma.user.aggregate({
        _sum: {
          totalVerifiedHours: true,
        },
      }),
    ]);

    return {
      success: true,
      data: {
        totalTeams,
        totalUsers,
        openDisputes,
        telegramLinkedCount,
        totalVerifiedHours: usersAggregate._sum.totalVerifiedHours || 0,
        recentTeams: teams,
      },
    };
  } catch (error: any) {
    if (!isAuthGuardError(error)) {
      console.error("[getMasterAdminMetrics Error]", error);
    }
    return {
      success: false,
      error: isAuthGuardError(error) ? error.message : "تعذر جلب مؤشرات الإدارة العامة.",
      data: {
        totalTeams: 0,
        totalUsers: 0,
        openDisputes: 0,
        telegramLinkedCount: 0,
        totalVerifiedHours: 0,
        recentTeams: [],
      },
    };
  }
}

export async function getTeamDashboardMetrics(teamId?: string) {
  try {
    const adminCtx = await requireTeamAdmin(teamId);
    const verifiedTeamId = adminCtx.teamId;

    // Batch into small groups (<= 3) to avoid saturating connection_limit=5
    const [activeInitiatives, openTasks, activeMembersCount] = await Promise.all([
      prisma.initiative.count({
        where: {
          teamId: verifiedTeamId,
          status: "ACTIVE",
        },
      }),
      prisma.task.count({
        where: {
          OR: [{ teamId: verifiedTeamId }, { parentInitiative: { teamId: verifiedTeamId } }],
          status: {
            in: [TaskStatus.OPEN, TaskStatus.ASSIGNED, TaskStatus.IN_PROGRESS, TaskStatus.IN_REVIEW],
          },
        },
      }),
      prisma.teamMember.count({
        where: { teamId: verifiedTeamId },
      }),
    ]);

    const [pendingSubmissions, activeDisputes] = await Promise.all([
      prisma.taskSubmission.findMany({
        where: {
          status: SubmissionStatus.PENDING,
          task: { parentInitiative: { teamId: verifiedTeamId } },
        },
        include: {
          task: {
            include: {
              parentInitiative: { select: { title: true } },
            },
          },
          volunteer: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      prisma.taskSubmission.findMany({
        where: {
          OR: [
            { status: SubmissionStatus.DISPUTED },
            { disputeStatus: DisputeStatus.OPEN },
          ],
          task: { parentInitiative: { teamId: verifiedTeamId } },
        },
        include: {
          task: {
            include: {
              parentInitiative: { select: { title: true } },
            },
          },
          volunteer: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
        },
        orderBy: { disputedAt: "desc" },
        take: 5,
      }),
    ]);

    const [recentTasks, approvedAgg] = await Promise.all([
      prisma.task.findMany({
        where: {
          parentInitiative: { teamId: verifiedTeamId },
        },
        include: {
          parentInitiative: { select: { id: true, title: true } },
          assignedTo: { select: { id: true, name: true, email: true, avatarUrl: true } },
          submissions: {
            where: { status: SubmissionStatus.APPROVED },
            select: { approvedHours: true, submittedHours: true },
            take: 1,
          },
        },
        orderBy: { createdAt: "desc" },
        take: 40,
      }),
      prisma.taskSubmission.aggregate({
        where: {
          status: SubmissionStatus.APPROVED,
          task: { parentInitiative: { teamId: verifiedTeamId } },
        },
        _sum: { approvedHours: true, submittedHours: true },
      }),
    ]);

    const pendingHoursTotal = pendingSubmissions.reduce(
      (sum, s) => sum + (s.submittedHours || 0),
      0
    );

    const totalHoursApproved =
      approvedAgg._sum.approvedHours ?? approvedAgg._sum.submittedHours ?? 0;

    return {
      success: true,
      data: {
        activeInitiatives,
        openTasks,
        pendingApprovalsCount: pendingSubmissions.length,
        pendingHoursTotal,
        activeDisputesCount: activeDisputes.length,
        pendingSubmissions,
        activeDisputes,
        recentCompletions: recentTasks,
        tasks: recentTasks,
        metrics: {
          totalHoursApproved,
          activeTasksCount: openTasks,
          activeVolunteersCount: activeMembersCount,
        },
      },
    };
  } catch (error: any) {
    if (!isAuthGuardError(error)) {
      console.error("[getTeamDashboardMetrics Error]", error);
    }
    return {
      success: false,
      error: isAuthGuardError(error) ? error.message : "تعذر جلب مؤشرات الفريق.",
      data: {
        activeInitiatives: 0,
        openTasks: 0,
        pendingApprovalsCount: 0,
        pendingHoursTotal: 0,
        activeDisputesCount: 0,
        pendingSubmissions: [],
        activeDisputes: [],
      },
    };
  }
}

/**
 * Fetches dashboard metrics strictly for the authenticated user.
 * Note: _userId is ignored; identity comes strictly from requireSession().
 */
export async function getVolunteerDashboardMetrics(_userId?: string) {
  try {
    const auth = await requireSession();

    const [user, activeTasks, pendingSubmissionsAgg] = await Promise.all([
      prisma.user.findUnique({
        where: { id: auth.userId },
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
          headline: true,
          portfolioSlug: true,
          bio: true,
          skills: true,
          totalVerifiedHours: true,
          telegramChatId: true,
          xp: true,
          currentStreak: true,
          badges: true,
        },
      }),
      prisma.task.findMany({
        where: {
          assignedToId: auth.userId,
          status: {
            in: [TaskStatus.OPEN, TaskStatus.ASSIGNED, TaskStatus.IN_PROGRESS, TaskStatus.IN_REVIEW],
          },
        },
        include: {
          parentInitiative: {
            include: { team: { select: { name: true } } },
          },
        },
        orderBy: { deadline: "asc" },
        take: 50,
      }),
      prisma.taskSubmission.aggregate({
        where: {
          volunteerId: auth.userId,
          status: SubmissionStatus.PENDING,
        },
        _sum: { submittedHours: true },
      }),
    ]);

    const pendingHoursTotal = pendingSubmissionsAgg._sum.submittedHours || 0;

    return {
      success: true,
      data: {
        user,
        totalVerifiedHours: user?.totalVerifiedHours || 0,
        assignedTasksCount: activeTasks.length,
        pendingHoursTotal,
        activeTasks,
      },
    };
  } catch (error: any) {
    if (!isAuthGuardError(error)) {
      console.error("[getVolunteerDashboardMetrics Error]", error);
    }
    return {
      success: false,
      error: isAuthGuardError(error) ? error.message : "تعذر جلب مؤشرات المتطوع.",
      data: {
        user: null,
        totalVerifiedHours: 0,
        assignedTasksCount: 0,
        pendingHoursTotal: 0,
        activeTasks: [],
      },
    };
  }
}
