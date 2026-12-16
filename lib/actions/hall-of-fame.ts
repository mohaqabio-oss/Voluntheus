"use server";

import { SubmissionStatus, TaskStatus } from "@prisma/client";
import { requireSession, requireTeamMember } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";

export interface MonthlyLeaderboardRow {
  userId: string;
  name: string | null;
  avatarUrl: string | null;
  portfolioSlug: string | null;
  customTitle: string | null;
  monthPoints: number;
  monthHours: number;
  completedTasksCount: number;
  currentStreak: number;
  timelySubmissions: number;
  totalVerifiedHours: number;
  xp: number;
}

export interface PastMonthlyWinnerRow {
  id: string;
  month: number;
  year: number;
  pointsEarned: number;
  hoursEarned: number;
  user: {
    id: string;
    name: string | null;
    avatarUrl: string | null;
    portfolioSlug: string | null;
    customTitle: string | null;
  };
}

export interface HallOfFameData {
  team: {
    id: string;
    name: string;
    slug: string;
    teamType: string;
    pointsPerHour: number;
    onTimeBonusPercent: number;
  } | null;
  currentMonth: number;
  currentYear: number;
  currentMonthLeaderboard: MonthlyLeaderboardRow[];
  pastWinners: PastMonthlyWinnerRow[];
  speedLeader: {
    id: string;
    name: string | null;
    avatarUrl: string | null;
    portfolioSlug: string | null;
    customTitle: string | null;
    fastestCompletionTime: number;
    totalVerifiedHours: number;
    xp: number;
  } | null;
  streakLeader: {
    id: string;
    name: string | null;
    avatarUrl: string | null;
    portfolioSlug: string | null;
    customTitle: string | null;
    currentStreak: number;
    maxStreak: number;
    timelySubmissions: number;
    xp: number;
  } | null;
}

export async function getHallOfFameData(teamId?: string): Promise<{
  success: boolean;
  data: HallOfFameData;
}> {
  const now = new Date();
  const currentYear = now.getUTCFullYear();
  const currentMonth = now.getUTCMonth() + 1;
  const monthStart = new Date(Date.UTC(currentYear, currentMonth - 1, 1));

  const emptyData: HallOfFameData = {
    team: null,
    currentMonth,
    currentYear,
    currentMonthLeaderboard: [],
    pastWinners: [],
    speedLeader: null,
    streakLeader: null,
  };

  try {
    await requireSession();
    const teamCtx = await requireTeamMember(teamId);

    const [teamRecord, teamMembers, completedThisMonth, rawPastWinners] =
      await Promise.all([
        prisma.team.findUnique({
          where: { id: teamCtx.teamId },
          select: {
            id: true,
            name: true,
            slug: true,
            teamType: true,
            pointsPerHour: true,
            onTimeBonusPercent: true,
          },
        }),
        prisma.teamMember.findMany({
          where: { teamId: teamCtx.teamId },
          select: {
            userId: true,
            customTitle: true,
            user: {
              select: {
                id: true,
                name: true,
                avatarUrl: true,
                portfolioSlug: true,
                xp: true,
                totalVerifiedHours: true,
                currentStreak: true,
                maxStreak: true,
                timelySubmissions: true,
                fastestCompletionTime: true,
              },
            },
          },
        }),
        prisma.task.findMany({
          where: {
            OR: [
              { teamId: teamCtx.teamId },
              { parentInitiative: { teamId: teamCtx.teamId } },
            ],
            status: TaskStatus.COMPLETED,
            assignedToId: { not: null },
            AND: [
              {
                OR: [
                  { completedAt: { gte: monthStart } },
                  { completedAt: null, updatedAt: { gte: monthStart } },
                ],
              },
            ],
          },
          select: {
            assignedToId: true,
            pointsAwarded: true,
            estimatedHours: true,
            actualHoursSpent: true,
            submissions: {
              where: { status: SubmissionStatus.APPROVED },
              select: { approvedHours: true, submittedHours: true },
              orderBy: { reviewedAt: "desc" },
              take: 1,
            },
          },
        }),
        prisma.monthlyAward.findMany({
          where: { teamId: teamCtx.teamId },
          orderBy: [{ year: "desc" }, { month: "desc" }],
          take: 12,
          include: {
            user: {
              select: {
                id: true,
                name: true,
                avatarUrl: true,
                portfolioSlug: true,
              },
            },
          },
        }),
      ]);

    const memberByUserId = new Map<
      string,
      (typeof teamMembers)[number]
    >();
    for (const m of teamMembers) {
      memberByUserId.set(m.userId, m);
    }

    const monthlyTotals = new Map<
      string,
      { monthPoints: number; monthHours: number; completedTasksCount: number }
    >();

    const pointsPerHour = teamRecord?.pointsPerHour ?? 100;

    for (const task of completedThisMonth) {
      if (!task.assignedToId) continue;
      const approvedSub = task.submissions[0];
      const hours =
        approvedSub?.approvedHours ??
        approvedSub?.submittedHours ??
        task.actualHoursSpent ??
        task.estimatedHours ??
        0;
      const points =
        task.pointsAwarded ?? Math.max(10, Math.round(hours * pointsPerHour));

      const prev = monthlyTotals.get(task.assignedToId) ?? {
        monthPoints: 0,
        monthHours: 0,
        completedTasksCount: 0,
      };
      monthlyTotals.set(task.assignedToId, {
        monthPoints: prev.monthPoints + points,
        monthHours: prev.monthHours + hours,
        completedTasksCount: prev.completedTasksCount + 1,
      });
    }

    const currentMonthLeaderboard: MonthlyLeaderboardRow[] = teamMembers
      .map((m) => {
        const stats = monthlyTotals.get(m.userId) ?? {
          monthPoints: 0,
          monthHours: 0,
          completedTasksCount: 0,
        };
        return {
          userId: m.user.id,
          name: m.user.name,
          avatarUrl: m.user.avatarUrl,
          portfolioSlug: m.user.portfolioSlug,
          customTitle: m.customTitle,
          monthPoints: stats.monthPoints,
          monthHours: Number(stats.monthHours.toFixed(1)),
          completedTasksCount: stats.completedTasksCount,
          currentStreak: m.user.currentStreak,
          timelySubmissions: m.user.timelySubmissions,
          totalVerifiedHours: m.user.totalVerifiedHours,
          xp: m.user.xp,
        };
      })
      .filter((row) => row.monthPoints > 0 || row.xp > 0)
      .sort((a, b) => {
        if (b.monthPoints !== a.monthPoints) return b.monthPoints - a.monthPoints;
        if (b.monthHours !== a.monthHours) return b.monthHours - a.monthHours;
        if (b.currentStreak !== a.currentStreak) {
          return b.currentStreak - a.currentStreak;
        }
        return b.xp - a.xp;
      })
      .slice(0, 25);

    const speedCandidates = teamMembers
      .filter(
        (m) =>
          m.user.fastestCompletionTime !== null &&
          m.user.fastestCompletionTime > 0
      )
      .sort(
        (a, b) =>
          (a.user.fastestCompletionTime ?? Infinity) -
          (b.user.fastestCompletionTime ?? Infinity)
      );

    const topSpeed = speedCandidates[0];
    const speedLeader = topSpeed
      ? {
          id: topSpeed.user.id,
          name: topSpeed.user.name,
          avatarUrl: topSpeed.user.avatarUrl,
          portfolioSlug: topSpeed.user.portfolioSlug,
          customTitle: topSpeed.customTitle,
          fastestCompletionTime: topSpeed.user.fastestCompletionTime!,
          totalVerifiedHours: topSpeed.user.totalVerifiedHours,
          xp: topSpeed.user.xp,
        }
      : null;

    const streakCandidates = teamMembers
      .filter((m) => m.user.currentStreak > 0)
      .sort((a, b) => {
        if (b.user.currentStreak !== a.user.currentStreak) {
          return b.user.currentStreak - a.user.currentStreak;
        }
        return b.user.timelySubmissions - a.user.timelySubmissions;
      });

    const topStreak = streakCandidates[0];
    const streakLeader = topStreak
      ? {
          id: topStreak.user.id,
          name: topStreak.user.name,
          avatarUrl: topStreak.user.avatarUrl,
          portfolioSlug: topStreak.user.portfolioSlug,
          customTitle: topStreak.customTitle,
          currentStreak: topStreak.user.currentStreak,
          maxStreak: topStreak.user.maxStreak,
          timelySubmissions: topStreak.user.timelySubmissions,
          xp: topStreak.user.xp,
        }
      : null;

    const pastWinners: PastMonthlyWinnerRow[] = rawPastWinners.map((w) => ({
      id: w.id,
      month: w.month,
      year: w.year,
      pointsEarned: w.pointsEarned,
      hoursEarned: w.hoursEarned,
      user: {
        id: w.user.id,
        name: w.user.name,
        avatarUrl: w.user.avatarUrl,
        portfolioSlug: w.user.portfolioSlug,
        customTitle: memberByUserId.get(w.user.id)?.customTitle ?? null,
      },
    }));

    return {
      success: true,
      data: {
        team: teamRecord,
        currentMonth,
        currentYear,
        currentMonthLeaderboard,
        pastWinners,
        speedLeader,
        streakLeader,
      },
    };
  } catch (error) {
    console.error("[getHallOfFameData Error]", error);
    return {
      success: false,
      data: emptyData,
    };
  }
}
