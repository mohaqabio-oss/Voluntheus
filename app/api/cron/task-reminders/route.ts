import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendTelegramNotification } from "@/lib/telegram";
import { TaskStatus } from "@prisma/client";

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
  return handleTaskReminders(req);
}

export async function POST(req: NextRequest) {
  return handleTaskReminders(req);
}

async function handleTaskReminders(req: NextRequest) {
  try {
    if (!verifyCronAuthorization(req)) {
      return NextResponse.json({ success: false, error: "غير مصرح بالوصول." }, { status: 401 });
    }

    const tasks = await prisma.task.findMany({
      where: {
        status: {
          in: [TaskStatus.ASSIGNED, TaskStatus.IN_PROGRESS],
        },
        deadline: {
          not: null,
        },
        reminder6hSent: false,
      },
      include: {
        assignedTo: {
          select: {
            id: true,
            name: true,
            email: true,
            telegramChatId: true,
            telegramNotificationsEnabled: true,
          },
        },
        parentInitiative: {
          select: {
            title: true,
            team: {
              select: { name: true },
            },
          },
        },
      },
    });

    const now = new Date();
    let reminders12hCount = 0;
    let reminders6hCount = 0;

    for (const task of tasks) {
      if (!task.deadline) continue;

      const deadlineDate = new Date(task.deadline);
      const diffMs = deadlineDate.getTime() - now.getTime();
      const hoursRemaining = diffMs / (1000 * 60 * 60);

      const teamName = task.parentInitiative?.team?.name || "منصة فولنثيوس";
      const assigneeChatId = task.assignedTo?.telegramChatId;
      const notificationsEnabled = task.assignedTo?.telegramNotificationsEnabled !== false;
      const formattedDeadline = deadlineDate.toLocaleString("ar-SA", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Riyadh",
      });

      // Condition 1: 12-Hour Friendly Reminder (<= 12h AND > 6h)
      if (hoursRemaining <= 12 && hoursRemaining > 6 && !task.reminder12hSent) {
        const messageText =
          `⏰ *[تذكير بموعد التسليم - 12 ساعة]*\n\n` +
          `تذكير: تبقى أقل من 12 ساعة على تسليم المهمة *[${task.title}]*.\n\n` +
          `🏛 الفريق: *${teamName}*\n` +
          `⏳ الموعد النهائي: ${formattedDeadline}\n\n` +
          `يرجى المبادرة بإنجاز مخرجاتك وتسليم العمل عبر منصة فولنثيوس.`;

        if (assigneeChatId && notificationsEnabled) {
          await sendTelegramNotification(assigneeChatId, messageText);
        }

        await prisma.task.update({
          where: { id: task.id },
          data: { reminder12hSent: true },
        });

        reminders12hCount++;
      }
      // Condition 2: 6-Hour Urgent Reminder (<= 6h AND not yet sent)
      else if (hoursRemaining <= 6 && !task.reminder6hSent) {
        const messageText =
          `🚨 *[تنبيه عاجل بموعد التسليم - 6 ساعات]*\n\n` +
          `عاجل: تبقى أقل من 6 ساعات على انتهاء وقت المهمة *[${task.title}]*! يرجى التسليم بأقرب وقت.\n\n` +
          `🏛 الفريق: *${teamName}*\n` +
          `⏳ الموعد النهائي: ${formattedDeadline}\n\n` +
          `إذا استغرقت المهمة وقتاً إضافياً، يمكنك تفعيل خيار الاعتراض على الساعات عند تسليم العمل للمشرف.`;

        if (assigneeChatId && notificationsEnabled) {
          await sendTelegramNotification(assigneeChatId, messageText);
        }

        await prisma.task.update({
          where: { id: task.id },
          data: {
            reminder6hSent: true,
            reminder12hSent: true,
          },
        });

        reminders6hCount++;
      }
    }

    return NextResponse.json({
      success: true,
      reminders12h: reminders12hCount,
      reminders6h: reminders6hCount,
      totalChecked: tasks.length,
      timestamp: now.toISOString(),
    });
  } catch (error: any) {
    console.error("[Task Reminders Cron Error]:", error);
    return NextResponse.json(
      { success: false, error: "تعذر معالجة تذكيرات المهام." },
      { status: 500 }
    );
  }
}
