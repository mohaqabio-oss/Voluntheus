import { prisma } from "@/lib/prisma";

export type TelegramEventType =
  | "TASK_ASSIGNED"
  | "TASK_COMPLETED"
  | "WORK_SUBMITTED"
  | "HOURS_APPROVED"
  | "HOURS_REJECTED"
  | "DISPUTE_OPENED"
  | "DISPUTE_RESOLVED"
  | "VOLUNTEER_JOIN_REQUEST"
  | "VOLUNTEER_ACCEPTED"
  | "VOLUNTEER_REJECTED";

interface DispatchParams {
  userId: string;
  eventType: TelegramEventType;
  payload: {
    taskId?: string;
    taskTitle?: string;
    teamName?: string;
    hours?: number;
    volunteerName?: string;
    disputeReason?: string;
    resolutionNotes?: string;
    url?: string;
    note?: string;
    reason?: string;
  };
}

export async function runInChunks<T, R>(
  items: T[],
  chunkSize: number,
  worker: (item: T) => Promise<R>
): Promise<PromiseSettledResult<R>[]> {
  const safeChunkSize = Math.max(1, chunkSize);
  const results: PromiseSettledResult<R>[] = [];
  for (let i = 0; i < items.length; i += safeChunkSize) {
    const chunk = items.slice(i, i + safeChunkSize);
    const chunkResults = await Promise.allSettled(chunk.map(worker));
    results.push(...chunkResults);
  }
  return results;
}

export async function sendTelegramApi(endpoint: string, body: any): Promise<any> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken || botToken === "your_telegram_bot_token_here") {
    console.log(`[Telegram API Disabled/Missing Token] Endpoint: ${endpoint}`);
    return { ok: true, simulated: true };
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8_000),
    });

    const data = await res.json();
    if (!res.ok) {
      console.warn(`[Telegram API Error] ${endpoint} status ${res.status}:`, data);
    }
    return data;
  } catch (err) {
    console.error(`[Telegram Network Error] ${endpoint}:`, err);
    return { ok: false, error: err };
  }
}

export async function sendFormalTelegramMessageToUser(userId: string, text: string) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        telegramChatId: true,
        telegramNotificationsEnabled: true,
      },
    });

    if (!user || !user.telegramChatId || !user.telegramNotificationsEnabled) {
      return { success: true, dispatched: false };
    }

    const payload = {
      chat_id: user.telegramChatId,
      text: `*[إشعار رسمي]*\n\n${text}`,
      parse_mode: "Markdown",
    };

    const res = await sendTelegramApi("sendMessage", payload);
    return { success: true, dispatched: true, data: res };
  } catch (err) {
    console.error("[sendFormalTelegramMessageToUser Error]:", err);
    return { success: false, error: err };
  }
}

export async function sendFormalTelegramMessageToTeamAdmins(teamId: string, text: string) {
  try {
    const admins = await prisma.teamMember.findMany({
      where: {
        teamId,
        role: { in: ["TEAM_OWNER", "TEAM_ADMIN"] },
        user: {
          telegramChatId: { not: null },
          telegramNotificationsEnabled: true,
        },
      },
      select: {
        user: {
          select: {
            telegramChatId: true,
          },
        },
      },
    });

    const chatIds = admins
      .map((a) => a.user.telegramChatId)
      .filter((id): id is string => Boolean(id));

    const results = await runInChunks(chatIds, 5, (chatId) =>
      sendTelegramNotification(chatId, `*[إشعار رسمي]*\n\n${text}`)
    );

    const dispatchedCount = results.filter(
      (r) => r.status === "fulfilled" && r.value.success
    ).length;

    return { success: true, dispatchedCount };
  } catch (err) {
    console.error("[sendFormalTelegramMessageToTeamAdmins Error]:", err);
    return { success: false, error: err };
  }
}

/**
 * Dispatches a formatted notification to a user's Telegram account if linked and enabled.
 */
export async function dispatchTelegramAlert({
  userId,
  eventType,
  payload,
}: DispatchParams): Promise<{ success: boolean; dispatched: boolean; message?: string }> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        telegramChatId: true,
        telegramNotificationsEnabled: true,
      },
    });

    if (!user || !user.telegramChatId || !user.telegramNotificationsEnabled) {
      return { success: true, dispatched: false, message: "User has no active Telegram routing configured." };
    }

    // Compose Markdown Message based on lifecycle event in professional Arabic
    let messageText = "";
    let replyMarkup: any = undefined;
    const prefix = "🌟 *[إشعار فولنثيوس]*\n";

    switch (eventType) {
      case "TASK_ASSIGNED":
        messageText =
          `${prefix}📋 *لديك مهمة جديدة* 🚀\n\n` +
          `تم تكليفك بمهمة: *${payload.taskTitle || "مهمة جديدة"}*\n` +
          `• الفريق: *${payload.teamName || "فريقك"}*\n` +
          `• الساعات التقديرية: *${payload.hours || 0} ساعة*\n\n` +
          `يمكنك قبول المهمة أو إنجازها مباشرة من الأزرار أدناه:`;

        if (payload.taskId) {
          replyMarkup = {
            inline_keyboard: [
              [
                { text: "قبول المهمة 🚀", callback_data: `accept_task:${payload.taskId}` },
                { text: "تحديد كمكتملة ✅", callback_data: `complete_task:${payload.taskId}` },
              ],
            ],
          };
        }
        break;

      case "TASK_COMPLETED":
        messageText =
          `${prefix}✅ *تم إنجاز المهمة بواسطة متطوع*\n\n` +
          `قام المتطوع *${payload.volunteerName || "أحد المتطوعين"}* بتحديد المهمة *${payload.taskTitle || "المهمة"}* كمكتملة.\n` +
          `• الفريق: *${payload.teamName || "فريقك"}*\n` +
          `• الساعات المراد اعتمادها: *${payload.hours || 0} ساعة*\n\n` +
          `يرجى مراجعة المهمة واعتماد الساعات في لوحة التحكم.`;
        break;

      case "VOLUNTEER_JOIN_REQUEST":
        messageText =
          `${prefix}📬 *طلب انضمام جديد*\n\n` +
          `تقدم *${payload.volunteerName || "متطوع جديد"}* بطلب انضمام إلى فريق *${payload.teamName || "فريقك"}*.\n` +
          (payload.note ? `• ملاحظة: _"${payload.note}"_\n\n` : "\n") +
          `يرجى مراجعة طلبات الانضمام في قائمة الأعضاء بلوحة التحكم.`;
        break;

      case "VOLUNTEER_ACCEPTED":
        messageText =
          `${prefix}🎉 *تم قبول طلب انضمامك!*\n\n` +
          `تهانينا! تم قبولك كعضو متطوع في فريق *${payload.teamName || "الفريق"}*.\n\n` +
          `يمكنك الآن الدخول إلى لوحة التحكم واستعراض المبادرات والمهام النشطة.`;
        break;

      case "VOLUNTEER_REJECTED":
        messageText =
          `${prefix}ℹ️ *تحديث بخصوص طلب الانضمام*\n\n` +
          `نود إعلامك بتحديث حالة طلب انضمامك إلى فريق *${payload.teamName || "الفريق"}*.\n\n` +
          `يمكنك التواصل مع منسق الفريق أو استكشاف مبادرات تطوعية أخرى عبر منصة فولنثيوس.`;
        break;

      case "WORK_SUBMITTED":
        messageText =
          `${prefix}📬 *تم استلام تسليم عمل جديد*\n\n` +
          `قام المتطوع *${payload.volunteerName || "أحد المتطوعين"}* بتسليم إنجاز مهمة: *${payload.taskTitle || "المهمة"}*\n` +
          `• الساعات المطالب بها: *${payload.hours || 0} ساعة*\n\n` +
          `يرجى المراجعة والاعتماد من خلال قائمة الموافقات في لوحة الإدارة.`;
        break;

      case "HOURS_APPROVED":
        const earnedXp = (payload as any).xp ?? Math.round((payload.hours || 1) * 100);
        messageText =
          `${prefix}🎉 *مبروك! تمت الموافقة على مهمتك وحصلت على ${earnedXp} نقطة خبرة (XP) جديدة!* 🌟\n\n` +
          `تم اعتماد إنجازك لمهمة: *${payload.taskTitle || "المهمة"}*\n` +
          `• الساعات المعتمدة: *+${payload.hours || 0} ساعة*\n` +
          `• نقاط الخبرة: *+${earnedXp} XP*\n` +
          `• تمت إضافة الساعات ونقاط الخبرة تلقائياً إلى جوازك التطوعي.`;
        break;

      case "HOURS_REJECTED":
        messageText =
          `${prefix}❌ *إعادة التسليم / يتطلب تعديلات*\n\n` +
          `لم يتم اعتماد تسليمك لمهمة *${payload.taskTitle || "المهمة"}*.\n` +
          `• ملاحظات الإدارة: _${payload.reason || payload.note || "يرجى مراجعة متطلبات المهمة والتعديل"}_`;
        break;

      case "DISPUTE_OPENED":
        messageText =
          `${prefix}⚠️ *تم تقديم اعتراض على الساعات*\n\n` +
          `تم فتح اعتراض بخصوص مهمة: *${payload.taskTitle || "المهمة"}*\n` +
          `• الساعات المعترض عليها: *${payload.hours || 0} ساعة*\n` +
          `• سبب الاعتراض: _${payload.disputeReason || "لم يتم توضيح السبب"}_\n\n` +
          `يتطلب مراجعة مسؤول الفريق للبت في النزاع.`;
        break;

      case "DISPUTE_RESOLVED":
        messageText =
          `${prefix}⚖️ *تمت تسوية الاعتراض بنجاح*\n\n` +
          `تمت تسوية النزاع لمهمة: *${payload.taskTitle || "المهمة"}*\n` +
          `• الساعات المقررة: *${payload.hours || 0} ساعة*\n` +
          `• ملاحظات القرار: _${payload.resolutionNotes || "تمت المراجعة والتحقق من الساعات"}_`;
        break;
    }

    const payloadBody: any = {
      chat_id: user.telegramChatId,
      text: messageText,
      parse_mode: "Markdown",
    };

    if (replyMarkup) {
      payloadBody.reply_markup = replyMarkup;
    }

    await sendTelegramApi("sendMessage", payloadBody);
    return { success: true, dispatched: true };
  } catch (err: any) {
    console.error("[Telegram Dispatch Failure]", err);
    return { success: false, dispatched: false, message: err?.message };
  }
}

/**
 * Broadcasts an open shift / self-serve task to all team members with Telegram linked.
 */
export async function broadcastOpenShiftTask({
  teamId,
  taskId,
  taskTitle,
  teamName,
  estimatedHours,
}: {
  teamId: string;
  taskId: string;
  taskTitle: string;
  teamName: string;
  estimatedHours: number;
}): Promise<{ totalNotified: number }> {
  try {
    const teamMembers = await prisma.teamMember.findMany({
      where: {
        teamId,
        user: {
          telegramChatId: { not: null },
          telegramNotificationsEnabled: true,
        },
      },
      select: {
        user: {
          select: { telegramChatId: true },
        },
      },
      take: 200,
    });

    const broadcastText =
      `🌟 *[إشعار فولنثيوس]*\n` +
      `🔔 *مهمة مفتوحة جديدة متاحة للاستلام:*\n\n` +
      `*${taskTitle}*\n` +
      `• الفريق: *${teamName}*\n` +
      `• الساعات التقديرية: *${estimatedHours} ساعة*\n\n` +
      `اضغط على الزر أدناه لاستلام المهمة والبدء في تنفيذها مباشرة 🚀`;

    const replyMarkup = {
      inline_keyboard: [
        [
          {
            text: "استلام المهمة 🚀",
            callback_data: `claim_task:${taskId}`,
          },
        ],
      ],
    };

    const recipients = teamMembers
      .map((m) => m.user.telegramChatId)
      .filter((id): id is string => Boolean(id));

    const results = await runInChunks(recipients, 5, (chatId) =>
      sendTelegramNotification(chatId, broadcastText, replyMarkup)
    );

    const count = results.filter(
      (r) => r.status === "fulfilled" && r.value.success
    ).length;

    return { totalNotified: count };
  } catch (err) {
    console.error("[broadcastOpenShiftTask Error]", err);
    return { totalNotified: 0 };
  }
}

/**
 * Sends a generic formatted Markdown notification to any telegram chatId.
 */
export async function sendTelegramNotification(
  chatId: string,
  markdownText: string,
  replyMarkup?: any
): Promise<{ success: boolean; error?: string }> {
  try {
    const payloadBody: any = {
      chat_id: chatId,
      text: markdownText,
      parse_mode: "Markdown",
    };
    if (replyMarkup) {
      payloadBody.reply_markup = replyMarkup;
    }
    const res = await sendTelegramApi("sendMessage", payloadBody);
    return { success: res.ok !== false };
  } catch (err: any) {
    console.error("[sendTelegramNotification Failure]", err);
    return { success: false, error: err?.message };
  }
}
