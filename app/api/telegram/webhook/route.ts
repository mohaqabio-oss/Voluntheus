import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { SubmissionStatus, TaskStatus } from "@prisma/client";
import { sendTelegramApi, dispatchTelegramAlert } from "@/lib/telegram";
import { verifyTelegramLinkToken } from "@/lib/telegram-link";

function verifyTelegramSecret(req: NextRequest): boolean {
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const providedSecret = req.headers.get("x-telegram-bot-api-secret-token");

  if (!expectedSecret || !providedSecret) {
    return false;
  }

  const expectedBuf = Buffer.from(expectedSecret, "utf8");
  const providedBuf = Buffer.from(providedSecret, "utf8");
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

export async function POST(req: NextRequest) {
  try {
    if (!verifyTelegramSecret(req)) {
      return NextResponse.json({ ok: false, error: "غير مصرح بالوصول." }, { status: 401 });
    }

    const update = await req.json();

    // 1. Handle incoming message (e.g. /start <signedToken>)
    if (update.message) {
      const { text, chat, from } = update.message;
      const chatId = String(chat?.id ?? "");
      const username = from?.username || from?.first_name || "متطوع";

      if (text && typeof text === "string" && text.startsWith("/start") && chatId) {
        const parts = text.trim().split(/\s+/);
        const rawPayload = parts.length > 1 ? parts[1].trim() : null;

        if (rawPayload) {
          const verified = verifyTelegramLinkToken(rawPayload);

          if (!verified.valid) {
            await sendTelegramApi("sendMessage", {
              chat_id: chatId,
              parse_mode: "Markdown",
              text:
                verified.reason === "EXPIRED"
                  ? "انتهت صلاحية رابط الربط (صالح لمدة 10 دقائق فقط). يرجى العودة إلى منصة فولنثيوس والنقر على «ربط تليجرام» للحصول على رابط جديد."
                  : "رابط الربط غير صالح أو غير موثوق. يرجى استخدام زر «ربط تليجرام» من داخل حسابك في منصة فولنثيوس.",
            });
            return NextResponse.json({ ok: true, linked: false });
          }

          const userId = verified.userId;
          const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { id: true, name: true, telegramChatId: true },
          });

          if (user) {
            // Prevent hijacking another user's already-linked Telegram chat
            if (user.telegramChatId && user.telegramChatId !== chatId) {
              await sendTelegramApi("sendMessage", {
                chat_id: chatId,
                parse_mode: "Markdown",
                text: "هذا الحساب مرتبط بالفعل بحساب تليجرام آخر. يرجى فصل الربط من إعدادات الحساب أولاً.",
              });
              return NextResponse.json({ ok: true, linked: false });
            }

            try {
              await prisma.user.update({
                where: { id: userId },
                data: {
                  telegramChatId: chatId,
                  telegramUsername: username,
                  telegramNotificationsEnabled: true,
                },
              });
            } catch (linkErr: any) {
              if (linkErr?.code === "P2002") {
                await sendTelegramApi("sendMessage", {
                  chat_id: chatId,
                  parse_mode: "Markdown",
                  text: "حساب تليجرام هذا مرتبط بالفعل بحساب آخر في منصة فولنثيوس.",
                });
                return NextResponse.json({ ok: true, linked: false });
              }
              throw linkErr;
            }

            await sendTelegramApi("sendMessage", {
              chat_id: chatId,
              parse_mode: "Markdown",
              text:
                `🎉 *تم الربط بنجاح مع فولنثيوس!*\n\n` +
                `مرحباً *${from?.first_name || user.name || "عزيزي المتطوع"}*، تم ربط حساب تليجرام الخاص بك بملفك الشخصي في منصة فولنثيوس بنجاح.\n\n` +
                `• ستتلقى الآن تنبيهات فورية للمهام المسندة إليك، واعتماد الساعات، ومستجدات فريقك.\n` +
                `• يمكنك قبول المهام وإرسالها للمراجعة واستلام المهام المفتوحة مباشرة من هذه المحادثة.`,
            });

            return NextResponse.json({ ok: true, linked: true, userId });
          }
        }

        await sendTelegramApi("sendMessage", {
          chat_id: chatId,
          parse_mode: "Markdown",
          text:
            `👋 *مرحباً بك في بوت فولنثيوس*\n\n` +
            `لربط حسابك وتلقي الإشعارات الفورية، يرجى تسجيل الدخول إلى لوحة التحكم الخاصة بك على منصة فولنثيوس والضغط على *"ربط تليجرام"*.`,
        });

        return NextResponse.json({ ok: true });
      }
    }

    // 2. Handle callback_query (Two-Way Interactive Buttons)
    if (update.callback_query) {
      const callback = update.callback_query;
      const data: string = typeof callback.data === "string" ? callback.data : "";
      const callbackId = callback.id;
      const chatId = callback.message?.chat?.id;
      const messageId = callback.message?.message_id;
      const telegramUserId = String(callback.from?.id ?? "");

      const volunteer = telegramUserId
        ? await prisma.user.findFirst({
            where: { telegramChatId: telegramUserId },
            select: { id: true, name: true, email: true },
          })
        : null;

      if (!volunteer) {
        await sendTelegramApi("answerCallbackQuery", {
          callback_query_id: callbackId,
          text: "يرجى ربط حسابك في فولنثيوس أولاً عبر لوحة التحكم.",
          show_alert: true,
        });
        return NextResponse.json({ ok: true, action: "unlinked_user" });
      }

      // a) Claim Open Task
      if (data.startsWith("claim_task:")) {
        const taskId = data.replace("claim_task:", "").trim();

        const task = await prisma.task.findUnique({
          where: { id: taskId },
          include: {
            parentInitiative: { include: { team: true } },
          },
        });

        if (!task) {
          await sendTelegramApi("answerCallbackQuery", {
            callback_query_id: callbackId,
            text: "عذراً، المهمة غير موجودة أو انتهت صلاحيتها.",
          });
          return NextResponse.json({ ok: true, action: "not_found" });
        }

        const owningTeamId = task.teamId || task.parentInitiative.teamId;

        const membership = await prisma.teamMember.findUnique({
          where: {
            teamId_userId: {
              teamId: owningTeamId,
              userId: volunteer.id,
            },
          },
        });

        if (!membership) {
          await sendTelegramApi("answerCallbackQuery", {
            callback_query_id: callbackId,
            text: "ليس لديك صلاحية استلام مهام هذا الفريق.",
            show_alert: true,
          });
          return NextResponse.json({ ok: true, action: "forbidden" });
        }

        // Atomic claim to prevent race conditions
        const claimed = await prisma.task.updateMany({
          where: {
            id: taskId,
            OR: [{ teamId: owningTeamId }, { parentInitiative: { teamId: owningTeamId } }],
            assignedToId: null,
            isOpenShift: true,
          },
          data: {
            teamId: owningTeamId,
            assignedToId: volunteer.id,
            status: TaskStatus.IN_PROGRESS,
          },
        });

        if (claimed.count === 0) {
          await sendTelegramApi("answerCallbackQuery", {
            callback_query_id: callbackId,
            text: "عذراً، تم استلام هذه المهمة مسبقاً من قِبل متطوع آخر.",
            show_alert: true,
          });
          if (chatId && messageId) {
            await sendTelegramApi("editMessageText", {
              chat_id: chatId,
              message_id: messageId,
              parse_mode: "Markdown",
              text: "تم استلام المهمة بواسطة متطوع آخر ✅",
              reply_markup: { inline_keyboard: [] },
            });
          }
          return NextResponse.json({ ok: true, action: "already_claimed" });
        }

        await sendTelegramApi("answerCallbackQuery", {
          callback_query_id: callbackId,
          text: "تم استلام المهمة بنجاح! بالتوفيق في إنجازها.",
        });

        if (chatId && messageId) {
          await sendTelegramApi("editMessageText", {
            chat_id: chatId,
            message_id: messageId,
            parse_mode: "Markdown",
            text:
              `🌟 *[إشعار فولنثيوس]*\n\n` +
              `تم استلام المهمة بواسطة *${volunteer.name || "متطوع"}* ✅\n\n` +
              `• المهمة: *${task.title}*\n` +
              `• الفريق: *${task.parentInitiative.team.name}*\n` +
              `• الساعات التقديرية: *${task.estimatedHours} ساعة*\n` +
              `• الحالة الحالية: *قيد التنفيذ*\n\n` +
              `عند الانتهاء من العمل، اضغط أدناه لإرسالها للمراجعة:`,
            reply_markup: {
              inline_keyboard: [
                [
                  {
                    text: "إرسال للمراجعة ✅",
                    callback_data: `complete_task:${taskId}`,
                  },
                ],
              ],
            },
          });
        }

        return NextResponse.json({ ok: true, action: "task_claimed" });
      }

      // b) Accept Task (ASSIGNED -> IN_PROGRESS)
      if (data.startsWith("accept_task:")) {
        const taskId = data.replace("accept_task:", "").trim();
        const task = await prisma.task.findUnique({
          where: { id: taskId },
          include: { parentInitiative: { include: { team: true } } },
        });

        if (!task) {
          await sendTelegramApi("answerCallbackQuery", {
            callback_query_id: callbackId,
            text: "المهمة غير موجودة أو تم حذفها.",
          });
          return NextResponse.json({ ok: true, action: "not_found" });
        }

        if (task.assignedToId !== volunteer.id) {
          await sendTelegramApi("answerCallbackQuery", {
            callback_query_id: callbackId,
            text: "هذه المهمة مسندة لمتطوع آخر.",
            show_alert: true,
          });
          return NextResponse.json({ ok: true, action: "forbidden" });
        }

        await prisma.task.update({
          where: { id: taskId },
          data: { status: TaskStatus.IN_PROGRESS },
        });

        await sendTelegramApi("answerCallbackQuery", {
          callback_query_id: callbackId,
          text: "تم قبول المهمة! تحولت الحالة إلى قيد التنفيذ.",
        });

        if (chatId && messageId) {
          await sendTelegramApi("editMessageText", {
            chat_id: chatId,
            message_id: messageId,
            parse_mode: "Markdown",
            text:
              `🌟 *[إشعار فولنثيوس]*\n📋 *تم قبول المهمة*\n\n` +
              `أنت الآن تعمل على: *${task.title}*\n` +
              `• الفريق: *${task.parentInitiative.team.name}*\n` +
              `• الساعات التقديرية: *${task.estimatedHours} ساعة*\n` +
              `• الحالة الحالية: *قيد التنفيذ*\n\n` +
              `عند انتهائك من المهمة، أرسلها للمراجعة عبر الزر أدناه:`,
            reply_markup: {
              inline_keyboard: [
                [
                  {
                    text: "إرسال للمراجعة ✅",
                    callback_data: `complete_task:${taskId}`,
                  },
                ],
              ],
            },
          });
        }

        return NextResponse.json({ ok: true, action: "task_accepted" });
      }

      // c) Submit Task for Review (IN_PROGRESS -> IN_REVIEW, never directly COMPLETED)
      if (data.startsWith("complete_task:")) {
        const taskId = data.replace("complete_task:", "").trim();
        const task = await prisma.task.findUnique({
          where: { id: taskId },
          include: {
            assignedTo: true,
            parentInitiative: {
              include: {
                team: {
                  include: {
                    members: {
                      where: { role: { in: ["TEAM_OWNER", "TEAM_ADMIN"] } },
                    },
                  },
                },
              },
            },
          },
        });

        if (!task) {
          await sendTelegramApi("answerCallbackQuery", {
            callback_query_id: callbackId,
            text: "المهمة غير موجودة أو تم حذفها.",
          });
          return NextResponse.json({ ok: true, action: "not_found" });
        }

        if (task.assignedToId !== volunteer.id) {
          await sendTelegramApi("answerCallbackQuery", {
            callback_query_id: callbackId,
            text: "لا يمكنك تسليم مهمة غير مسندة إليك.",
            show_alert: true,
          });
          return NextResponse.json({ ok: true, action: "forbidden" });
        }

        if (task.status === TaskStatus.COMPLETED || task.status === TaskStatus.IN_REVIEW) {
          await sendTelegramApi("answerCallbackQuery", {
            callback_query_id: callbackId,
            text: "تم إرسال هذه المهمة للمراجعة أو اعتمادها مسبقاً.",
          });
          return NextResponse.json({ ok: true, action: "already_submitted" });
        }

        await prisma.$transaction([
          prisma.task.update({
            where: { id: taskId },
            data: { status: TaskStatus.IN_REVIEW },
          }),
          prisma.taskSubmission.create({
            data: {
              taskId: task.id,
              volunteerId: volunteer.id,
              submittedHours: task.estimatedHours,
              notes: "تم تسليم المهمة للمراجعة عبر بوت تليجرام.",
              links: [],
              status: SubmissionStatus.PENDING,
            },
          }),
        ]);

        await sendTelegramApi("answerCallbackQuery", {
          callback_query_id: callbackId,
          text: "تم إرسال المهمة للمراجعة بنجاح. بانتظار اعتماد الإدارة لإضافة الساعات.",
        });

        if (chatId && messageId) {
          await sendTelegramApi("editMessageText", {
            chat_id: chatId,
            message_id: messageId,
            parse_mode: "Markdown",
            text:
              `🌟 *[إشعار فولنثيوس]*\n📬 *تم إرسال المهمة للمراجعة*\n\n` +
              `تم إرسال المهمة *${task.title}* للمراجعة بنجاح. بانتظار اعتماد الإدارة لإضافة الساعات.\n` +
              `• الفريق: *${task.parentInitiative.team.name}*\n` +
              `• الساعات المقدرة: *${task.estimatedHours} ساعة*\n` +
              `• الحالة الحالية: *قيد المراجعة*`,
            reply_markup: { inline_keyboard: [] },
          });
        }

        for (const m of task.parentInitiative.team.members) {
          await dispatchTelegramAlert({
            userId: m.userId,
            eventType: "WORK_SUBMITTED",
            payload: {
              taskTitle: task.title,
              teamName: task.parentInitiative.team.name,
              volunteerName: task.assignedTo?.name || volunteer.name || "متطوع الفريق",
              hours: task.estimatedHours,
            },
          });
        }

        return NextResponse.json({ ok: true, action: "task_submitted_for_review" });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error("[Telegram Webhook Route Error]", err);
    return NextResponse.json({ ok: false, error: "تعذر معالجة طلب الويب هوك." }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    status: "active",
    endpoint: "/api/telegram/webhook",
    timestamp: new Date().toISOString(),
  });
}
