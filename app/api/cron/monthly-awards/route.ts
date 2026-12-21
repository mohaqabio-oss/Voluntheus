import crypto from "crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { SubmissionStatus, TaskStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { formatArabicMonthYear } from "@/lib/arabic-labels";
import { getTeamCacheTag, getUserCacheTag } from "@/lib/server/public-cache";
import { getTerminology } from "@/lib/terminology";
import { sendTelegramNotification, runInChunks } from "@/lib/telegram";

export const maxDuration = 60;

function verifyCronAuthorization(req: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");

  if (!cronSecret || !authHeader) {
    return false;
  }

  const expected = `Bearer ${cronSecret}`;
  const expectedBuf = Buffer.from(expected, "utf8");
  const providedBuf = Buffer.from(authHeader, "utf8");

  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

export async function POST(req: NextRequest) {
  try {
    if (!verifyCronAuthorization(req)) {
      return NextResponse.json(
        { success: false, error: "غير مصرح بالوصول." },
        { status: 401 }
      );
    }

    const now = new Date();
    // Previous calendar month in UTC
    const periodStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)
    );
    const periodEnd = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
    );
    const targetYear = periodStart.getUTCFullYear();
    const targetMonth = periodStart.getUTCMonth() + 1;
    const monthLabelAr = formatArabicMonthYear(targetMonth, targetYear);

    const teams = await prisma.team.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        teamType: true,
        pointsPerHour: true,
      },
    });

    const winners: Array<{
      teamId: string;
      teamName: string;
      userId: string;
      userName: string | null;
      pointsEarned: number;
      hoursEarned: number;
      alreadyAwarded: boolean;
    }> = [];

    const pendingTelegramMessages: Array<{ chatId: string; message: string }> = [];

    for (const team of teams) {
      const existingAward = await prisma.monthlyAward.findUnique({
        where: {
          teamId_year_month: {
            teamId: team.id,
            year: targetYear,
            month: targetMonth,
          },
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      if (existingAward) {
        winners.push({
          teamId: team.id,
          teamName: team.name,
          userId: existingAward.userId,
          userName: existingAward.user.name,
          pointsEarned: existingAward.pointsEarned,
          hoursEarned: existingAward.hoursEarned,
          alreadyAwarded: true,
        });
        continue;
      }

      const completedTasks = await prisma.task.findMany({
        where: {
          OR: [{ teamId: team.id }, { parentInitiative: { teamId: team.id } }],
          status: TaskStatus.COMPLETED,
          assignedToId: { not: null },
          AND: [
            {
              OR: [
                {
                  completedAt: {
                    gte: periodStart,
                    lt: periodEnd,
                  },
                },
                {
                  completedAt: null,
                  updatedAt: {
                    gte: periodStart,
                    lt: periodEnd,
                  },
                },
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
      });

      if (completedTasks.length === 0) {
        continue;
      }

      const totals = new Map<
        string,
        { pointsEarned: number; hoursEarned: number }
      >();

      for (const task of completedTasks) {
        if (!task.assignedToId) continue;
        const approvedSub = task.submissions[0];
        const hours =
          approvedSub?.approvedHours ??
          approvedSub?.submittedHours ??
          task.actualHoursSpent ??
          task.estimatedHours ??
          0;
        const points =
          task.pointsAwarded ??
          Math.max(10, Math.round(hours * (team.pointsPerHour || 100)));

        const prev = totals.get(task.assignedToId) ?? {
          pointsEarned: 0,
          hoursEarned: 0,
        };
        totals.set(task.assignedToId, {
          pointsEarned: prev.pointsEarned + points,
          hoursEarned: prev.hoursEarned + hours,
        });
      }

      let bestUserId: string | null = null;
      let bestStats = { pointsEarned: 0, hoursEarned: 0 };

      for (const [userId, stats] of totals.entries()) {
        if (
          stats.pointsEarned > bestStats.pointsEarned ||
          (stats.pointsEarned === bestStats.pointsEarned &&
            stats.hoursEarned > bestStats.hoursEarned)
        ) {
          bestUserId = userId;
          bestStats = stats;
        }
      }

      if (!bestUserId || bestStats.pointsEarned <= 0) {
        continue;
      }

      const terms = getTerminology(team.teamType);
      const badgeId = `member-of-month-${team.id}-${targetYear}-${targetMonth}`;

      let winnerUser: {
        id: string;
        name: string | null;
        badges: string | null;
        telegramChatId: string | null;
        portfolioSlug: string | null;
      } | null = null;

      try {
        winnerUser = await prisma.$transaction(async (tx) => {
          await tx.monthlyAward.create({
            data: {
              teamId: team.id,
              userId: bestUserId!,
              month: targetMonth,
              year: targetYear,
              pointsEarned: bestStats.pointsEarned,
              hoursEarned: Number(bestStats.hoursEarned.toFixed(2)),
            },
          });

          const user = await tx.user.findUnique({
            where: { id: bestUserId! },
            select: {
              id: true,
              name: true,
              badges: true,
              telegramChatId: true,
              portfolioSlug: true,
            },
          });

          if (!user) return null;

          let badgesList: any[] = [];
          if (user.badges) {
            try {
              const parsed = JSON.parse(user.badges);
              if (Array.isArray(parsed)) badgesList = parsed;
            } catch {}
          }

          if (!badgesList.some((b) => b.id === badgeId)) {
            badgesList.push({
              id: badgeId,
              name: terms.memberOfMonthTitle,
              nameAr: `${terms.memberOfMonthTitle} — ${team.name}`,
              description: `حاز على لقب ${terms.memberOfMonthTitle} في فريق ${team.name} عن شهر ${monthLabelAr} برصيد ${bestStats.pointsEarned} نقطة.`,
              awardedAt: now.toISOString(),
            });
          }

          await tx.user.update({
            where: { id: user.id },
            data: {
              memberOfMonthCount: { increment: 1 },
              badges: JSON.stringify(badgesList),
            },
          });

          return user;
        });
      } catch (txErr: any) {
        if (txErr?.code === "P2002") {
          continue;
        }
        throw txErr;
      }

      if (!winnerUser) continue;

      if (winnerUser.telegramChatId) {
        const message =
          `🌟 *[إعلان تكريم فولنثيوس الرسمي]*\n` +
          `🏆 *تهانينا الحارة! تم اختيارك «${terms.memberOfMonthTitle}» في فريق ${team.name} (${monthLabelAr})!*\n\n` +
          `مرحباً *${winnerUser.name || "عزيزي العضو"}*، تقديراً لأدائك المتميز وإنجازاتك الموثقة:\n\n` +
          `• النقاط المكتسبة: ${bestStats.pointsEarned} نقطة خبرة\n` +
          `• الساعات المعتمدة: ${bestStats.hoursEarned.toFixed(1)} ساعة\n` +
          `• تم توثيق الوسام رسمياً في جوازك وصفحة الفريق.\n\n` +
          `شكراً لعطائك المستمر وأثرك الملهم! 🚀`;

        pendingTelegramMessages.push({
          chatId: winnerUser.telegramChatId,
          message,
        });
      }

      if (team.slug) {
        revalidateTag(getTeamCacheTag(team.slug), { expire: 0 });
        revalidatePath(`/teams/${team.slug}`);
      }
      if (winnerUser.portfolioSlug) {
        revalidateTag(getUserCacheTag(winnerUser.portfolioSlug), { expire: 0 });
        revalidatePath(`/p/${winnerUser.portfolioSlug}`);
      }

      winners.push({
        teamId: team.id,
        teamName: team.name,
        userId: winnerUser.id,
        userName: winnerUser.name,
        pointsEarned: bestStats.pointsEarned,
        hoursEarned: Number(bestStats.hoursEarned.toFixed(2)),
        alreadyAwarded: false,
      });
    }

    if (pendingTelegramMessages.length > 0) {
      await runInChunks(pendingTelegramMessages, 5, (item) =>
        sendTelegramNotification(item.chatId, item.message)
      );
    }

    revalidatePath("/dashboard/hall-of-fame");

    return NextResponse.json({
      success: true,
      period: { year: targetYear, month: targetMonth, labelAr: monthLabelAr },
      awardedCount: winners.filter((w) => !w.alreadyAwarded).length,
      winners,
    });
  } catch (error: any) {
    console.error("[Monthly Awards Cron Error]", error);
    return NextResponse.json(
      { success: false, error: "تعذر تنفيذ مهمة الجوائز الشهرية." },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  return POST(req);
}
