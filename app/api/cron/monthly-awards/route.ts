import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendTelegramNotification } from "@/lib/telegram";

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
      return NextResponse.json({ success: false, error: "غير مصرح بالوصول." }, { status: 401 });
    }

    const topUser = await prisma.user.findFirst({
      where: {
        xp: { gt: 0 },
      },
      orderBy: {
        xp: "desc",
      },
      select: {
        id: true,
        name: true,
        email: true,
        xp: true,
        badges: true,
        telegramChatId: true,
        memberOfMonthCount: true,
      },
    });

    if (!topUser) {
      return NextResponse.json({ success: true, message: "لا يوجد متطوعون نشطون بنقاط خبرة حالياً." });
    }

    let badgesList: any[] = [];
    try {
      if (topUser.badges) {
        badgesList = JSON.parse(topUser.badges);
        if (!Array.isArray(badgesList)) badgesList = [];
      }
    } catch {
      badgesList = [];
    }

    const now = new Date();
    const currentMonthName = now.toLocaleString("ar-SA", {
      month: "long",
      year: "numeric",
      timeZone: "Asia/Riyadh",
    });
    const badgeId = `member-of-month-${now.getFullYear()}-${now.getMonth() + 1}`;
    const alreadyAwarded = badgesList.some((b) => b.id === badgeId);

    if (!alreadyAwarded) {
      const awardBadge = {
        id: badgeId,
        title: "متطوع الشهر",
        description: `تكريم التميز والريادة للشهر (${currentMonthName}) برصيد ${topUser.xp} نقطة خبرة`,
        icon: "Trophy",
        awardedAt: now.toISOString(),
      };

      badgesList.push(awardBadge);

      await prisma.user.update({
        where: { id: topUser.id },
        data: {
          memberOfMonthCount: { increment: 1 },
          badges: JSON.stringify(badgesList),
        },
      });

      if (topUser.telegramChatId) {
        const message =
          `🌟 *[إعلان تكريم فولنثيوس الرسمي]*\n` +
          `🏆 *تهانينا الحارة! تم اختيارك "متطوع الشهر" (${currentMonthName})!*\n\n` +
          `مرحباً *${topUser.name || "عزيزي المتطوع"}*، تقديراً لأدائك المتميز ومساهماتك المشرفة وحصولك على أعلى نقاط خبرة (${topUser.xp} نقطة):\n\n` +
          `• تم منحك وسام الشرف "متطوع الشهر" رسمياً 🏅\n` +
          `• تم توثيق الوسام في جوازك التطوعي وملفك العام.\n\n` +
          `شكراً لعطائك المستمر وأثرك الملهم في المجتمع! 🚀`;

        await sendTelegramNotification(topUser.telegramChatId, message);
      }
    }

    return NextResponse.json({
      success: true,
      winner: {
        id: topUser.id,
        name: topUser.name,
        xp: topUser.xp,
        alreadyAwarded,
      },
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
