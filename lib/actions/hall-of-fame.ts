"use server";

import { requireSession } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";

export interface HallOfFameData {
  monthLeader: {
    id: string;
    name: string | null;
    email: string;
    avatarUrl: string | null;
    portfolioSlug: string | null;
    xp: number;
    totalVerifiedHours: number;
    memberOfMonthCount: number;
    activeOrganizationTitle: string | null;
    badges: string | null;
  } | null;
  speedLeader: {
    id: string;
    name: string | null;
    email: string;
    avatarUrl: string | null;
    portfolioSlug: string | null;
    fastestCompletionTime: number | null;
    totalVerifiedHours: number;
    xp: number;
    activeOrganizationTitle: string | null;
  } | null;
  streakLeader: {
    id: string;
    name: string | null;
    email: string;
    avatarUrl: string | null;
    portfolioSlug: string | null;
    currentStreak: number;
    maxStreak: number;
    timelySubmissions: number;
    xp: number;
  } | null;
  topXpUsers: Array<{
    id: string;
    name: string | null;
    email: string;
    avatarUrl: string | null;
    portfolioSlug: string | null;
    xp: number;
    totalVerifiedHours: number;
    memberOfMonthCount: number;
    currentStreak: number;
    badges: string | null;
  }>;
}

export async function getHallOfFameData(): Promise<{
  success: boolean;
  data: HallOfFameData;
}> {
  try {
    await requireSession();

    const [monthLeader, speedLeader, streakLeader, topXpUsers] = await Promise.all([
      prisma.user.findFirst({
        where: { xp: { gt: 0 } },
        orderBy: [{ memberOfMonthCount: "desc" }, { xp: "desc" }],
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          portfolioSlug: true,
          xp: true,
          totalVerifiedHours: true,
          memberOfMonthCount: true,
          activeOrganizationTitle: true,
          badges: true,
        },
      }),
      prisma.user.findFirst({
        where: { fastestCompletionTime: { not: null, gt: 0 } },
        orderBy: { fastestCompletionTime: "asc" },
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          portfolioSlug: true,
          fastestCompletionTime: true,
          totalVerifiedHours: true,
          xp: true,
          activeOrganizationTitle: true,
        },
      }),
      prisma.user.findFirst({
        where: { currentStreak: { gt: 0 } },
        orderBy: { currentStreak: "desc" },
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          portfolioSlug: true,
          currentStreak: true,
          maxStreak: true,
          timelySubmissions: true,
          xp: true,
        },
      }),
      prisma.user.findMany({
        where: { xp: { gt: 0 } },
        orderBy: { xp: "desc" },
        take: 20,
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          portfolioSlug: true,
          xp: true,
          totalVerifiedHours: true,
          memberOfMonthCount: true,
          currentStreak: true,
          badges: true,
        },
      }),
    ]);

    return {
      success: true,
      data: {
        monthLeader: monthLeader ? { ...monthLeader, email: "" } : null,
        speedLeader: speedLeader ? { ...speedLeader, email: "" } : null,
        streakLeader: streakLeader ? { ...streakLeader, email: "" } : null,
        topXpUsers: topXpUsers.map((u) => ({ ...u, email: "" })),
      },
    };
  } catch (error: any) {
    console.error("[getHallOfFameData Error]", error);
    return {
      success: false,
      data: {
        monthLeader: null,
        speedLeader: null,
        streakLeader: null,
        topXpUsers: [],
      },
    };
  }
}
