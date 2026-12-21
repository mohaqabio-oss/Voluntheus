import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendTelegramNotification, runInChunks } from "@/lib/telegram";
import { TaskStatus } from "@prisma/client";

export const maxDuration = 60;

const DAY_NAMES_AR = [
  "الأحد",
  "الإثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
  "السبت",
];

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

export async function GET(req: NextRequest) {
  return handleWeeklyDigest(req);
}

export async function POST(req: NextRequest) {
  return handleWeeklyDigest(req);
}

async function handleWeeklyDigest(req: NextRequest) {
  try {
    if (!verifyCronAuthorization(req)) {
      return NextResponse.json({ success: false, error: "غير مصرح بالوصول." }, { status: 401 });
    }

    const volunteers = await prisma.user.findMany({
      where: {
        telegramChatId: { not: null },
        telegramNotificationsEnabled: true,
      },
      select: {
        id: true,
        name: true,
        telegramChatId: true,
      },
      take: 500,
    });

    if (volunteers.length === 0) {
      return NextResponse.json({
        ok: true,
        message: "لا يوجد متطوعون مرتبطون بتليجرام حالياً.",
        dispatchedCount: 0,
      });
    }

    const now = new Date();
    const nextWeek = new Date();
    nextWeek.setDate(now.getDate() + 7);
    const appUrl = process.env.NEXTAUTH_URL || "https://voluntheus.pmthiq.online";
    const calendarUrl = `${appUrl.replace(/\/$/, "")}/dashboard/tasks?tab=calendar`;

    let dispatchedCount = 0;

    await runInChunks(volunteers, 5, async (volunteer) => {
      if (!volunteer.telegramChatId) return;

      const routineTasks = await prisma.task.findMany({
        where: {
          assignedToId: volunteer.id,
          isWeeklyRoutine: true,
          status: { notIn: [TaskStatus.COMPLETED, TaskStatus.CANCELLED] },
        },
        select: {
          title: true,
          dayOfWeek: true,
          estimatedHours: true,
          parentInitiative: {
            select: {
              team: { select: { name: true } },
            },
          },
        },
        orderBy: { dayOfWeek: "asc" },
        take: 25,
      });

      const upcomingTasks = await prisma.task.findMany({
        where: {
          assignedToId: volunteer.id,
          isWeeklyRoutine: false,
          status: {
            in: [TaskStatus.ASSIGNED, TaskStatus.IN_PROGRESS, TaskStatus.IN_REVIEW],
          },
          deadline: { gte: now, lte: nextWeek },
        },
        select: {
          title: true,
          deadline: true,
          estimatedHours: true,
        },
        orderBy: { deadline: "asc" },
        take: 25,
      });

      if (routineTasks.length === 0 && upcomingTasks.length === 0) {
        return;
      }

      let message =
        `🌟 *[ملخص فولنثيوس الأسبوعي]* 📅\n` +
        `مرحباً *${volunteer.name || "عزيزي المتطوع"}*! إليك ملخص التزاماتك ومهامك للأسبوع القادم:\n\n`;

      if (routineTasks.length > 0) {
        message += `🔁 *المهام الأسبوعية المتكررة:*\n`;
        for (const task of routineTasks) {
          const dayName =
            task.dayOfWeek !== null && task.dayOfWeek !== undefined
              ? DAY_NAMES_AR[task.dayOfWeek] || "أسبوعياً"
              : "أسبوعياً";
          const orgName = task.parentInitiative?.team?.name || "الفريق";
          message += `• *${dayName}*: ${task.title} _(${task.estimatedHours} س • ${orgName})_\n`;
        }
        message += `\n`;
      }

      if (upcomingTasks.length > 0) {
        message += `⏳ *المهام المستحقة خلال هذا الأسبوع:*\n`;
        for (const task of upcomingTasks) {
          const dueStr = task.deadline
            ? new Date(task.deadline).toLocaleDateString("ar-SA", {
                weekday: "short",
                month: "short",
                day: "numeric",
                timeZone: "Asia/Riyadh",
              })
            : "هذا الأسبوع";
          message += `• *${task.title}* (الموعد: ${dueStr} • ${task.estimatedHours} س)\n`;
        }
        message += `\n`;
      }

      message += `🚀 _إدارة جدولك عبر فولنثيوس:_ \n${calendarUrl}`;

      const result = await sendTelegramNotification(volunteer.telegramChatId, message, {
        inline_keyboard: [
          [
            {
              text: "فتح تقويم المهام 📅",
              url: calendarUrl,
            },
          ],
        ],
      });

      if (result.success) {
        dispatchedCount++;
      }
    });

    return NextResponse.json({
      ok: true,
      totalVolunteers: volunteers.length,
      dispatchedCount,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error("[Weekly Digest Cron Error]", error);
    return NextResponse.json(
      { success: false, error: "تعذر إرسال الملخص الأسبوعي." },
      { status: 500 }
    );
  }
}
