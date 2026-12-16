import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Trophy,
  Zap,
  Flame,
  Sparkles,
  ExternalLink,
  Crown,
  Medal,
  Award,
  CheckCircle2,
} from "lucide-react";
import { getHallOfFameData } from "@/lib/actions/hall-of-fame";
import { formatArabicMonthYear } from "@/lib/arabic-labels";
import { getTerminology } from "@/lib/terminology";

export const metadata: Metadata = {
  title: "لوحة الشرف والتميز | فولنثيوس",
  description:
    "الترتيب المباشر للشهر الحالي وسجل أبطال الشهر والأعضاء الأكثر إنجازاً ونقاط خبرة في الفريق.",
};

export default async function HallOfFamePage() {
  const { data } = await getHallOfFameData();
  const {
    team,
    currentMonth,
    currentYear,
    currentMonthLeaderboard,
    pastWinners,
    speedLeader,
    streakLeader,
  } = data;

  const terms = getTerminology(team?.teamType);
  const currentMonthLabel = formatArabicMonthYear(currentMonth, currentYear);
  const monthLeader = currentMonthLeaderboard[0] ?? null;

  return (
    <div className="space-y-6 pb-8" dir="rtl">
      {/* Calm Executive Header Card */}
      <div className="rounded-2xl bg-white p-6 md:p-8 shadow-sm border border-[#E2E8F0]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
                <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                <span>منصة التكريم الشهرية • {currentMonthLabel}</span>
              </span>
              {team && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488] text-xs font-bold">
                  <span>{team.name}</span>
                </span>
              )}
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-[#0F172A]">
              لوحة الشرف ورواد التأثير
            </h1>
            <p className="text-sm text-[#475569] leading-relaxed">
              تعتمد المنافسة على النقاط المعتمدة من المهام المكتملة خلال هذا
              الشهر، مع توثيق لقب {terms.memberOfMonthTitle} تلقائياً لكل فريق في
              جواز العضو وصفحة الفريق العامة.
            </p>
            {team && (
              <div className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-[11px] font-semibold text-[#475569]">
                <span className="text-[#0D9488] font-bold">معادلة الفريق:</span>
                <span>{team.pointsPerHour} نقطة / ساعة معتمدة</span>
                <span>•</span>
                <span>+{team.onTimeBonusPercent}% للالتزام بالموعد</span>
                <span>•</span>
                <span>+20 نقطة للمهمة المفتوحة</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 self-start lg:self-center shrink-0">
            <div className="px-4 py-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] text-center min-w-[120px]">
              <span className="text-[11px] font-semibold text-[#475569] block">
                المتنافسون هذا الشهر
              </span>
              <span className="text-2xl font-black text-[#0D9488] tabular-nums">
                {currentMonthLeaderboard.length}
              </span>
              <span className="text-[11px] text-[#64748B] block">
                {terms.volunteer}
              </span>
            </div>
            <div className="px-4 py-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] text-center min-w-[120px]">
              <span className="text-[11px] font-semibold text-[#475569] block">
                الأوسمة الشهرية
              </span>
              <span className="text-2xl font-black text-[#0F172A] tabular-nums">
                {pastWinners.length}
              </span>
              <span className="text-[11px] text-[#64748B] block">
                تتويج موثق
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Podium Cards: Live Month Leader, Speed Leader, Streak Master */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* 1. Live Month Leader */}
        <div className="rounded-2xl bg-white border border-amber-200 p-6 shadow-xs flex flex-col justify-between space-y-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-bold border border-amber-200">
              <Crown className="h-4 w-4 text-amber-600" />
              <span>متصدر الشهر الحالي</span>
            </span>
            <span className="text-xl font-black text-amber-600 tabular-nums">
              #1
            </span>
          </div>

          {monthLeader ? (
            <div className="space-y-4 text-center">
              <div className="relative inline-block mx-auto">
                {monthLeader.avatarUrl ? (
                  <img
                    src={monthLeader.avatarUrl}
                    alt={monthLeader.name || terms.memberOfMonthTitle}
                    className="h-20 w-20 rounded-2xl object-cover ring-4 ring-amber-200 shadow-sm mx-auto bg-white"
                  />
                ) : (
                  <div className="h-20 w-20 rounded-2xl bg-amber-500 text-white font-black text-2xl flex items-center justify-center ring-4 ring-amber-200 shadow-sm mx-auto">
                    {(monthLeader.name || "م").trim().charAt(0)}
                  </div>
                )}
                <div className="absolute -bottom-2 -end-2 h-7 w-7 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-sm border-2 border-white">
                  <Trophy className="h-3.5 w-3.5" />
                </div>
              </div>

              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#0F172A]">
                  {monthLeader.name || "عضو متميز"}
                </h3>
                {monthLeader.customTitle && (
                  <span className="inline-block rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-2.5 py-0.5 text-[11px] font-bold text-[#0D9488]">
                    {monthLeader.customTitle}
                  </span>
                )}
                <p className="text-xs text-amber-700 font-medium">
                  المرشح الأول للقب {terms.memberOfMonthTitle}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[#E2E8F0]">
                <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="text-[11px] text-[#475569] block">
                    نقاط الشهر
                  </span>
                  <span className="text-sm font-black text-[#0D9488] tabular-nums">
                    {monthLeader.monthPoints} نقطة
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="text-[11px] text-[#475569] block">
                    ساعات الشهر
                  </span>
                  <span className="text-sm font-black text-[#0F172A] tabular-nums">
                    {monthLeader.monthHours.toFixed(1)} س
                  </span>
                </div>
              </div>

              {monthLeader.portfolioSlug && (
                <Link
                  href={`/p/${monthLeader.portfolioSlug}`}
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D9488] hover:text-[#0F766E] hover:underline"
                >
                  <span>عرض الجواز والتكريمات</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-[#64748B]">
              ستظهر الصدارة هنا فور اعتماد أول مهمة خلال {currentMonthLabel}.
            </div>
          )}
        </div>

        {/* 2. Speed Leader */}
        <div className="rounded-2xl bg-white border border-sky-200 p-6 shadow-xs flex flex-col justify-between space-y-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 text-sky-800 text-xs font-bold border border-sky-200">
              <Zap className="h-4 w-4 text-sky-600" />
              <span>الأسرع إنجازاً</span>
            </span>
            <span className="p-1.5 rounded-lg bg-sky-50 text-sky-600">
              <Zap className="h-4 w-4" />
            </span>
          </div>

          {speedLeader ? (
            <div className="space-y-4 text-center">
              <div className="relative inline-block mx-auto">
                {speedLeader.avatarUrl ? (
                  <img
                    src={speedLeader.avatarUrl}
                    alt={speedLeader.name || "الأسرع إنجازاً"}
                    className="h-20 w-20 rounded-2xl object-cover ring-4 ring-sky-200 shadow-sm mx-auto bg-white"
                  />
                ) : (
                  <div className="h-20 w-20 rounded-2xl bg-sky-600 text-white font-black text-2xl flex items-center justify-center ring-4 ring-sky-200 shadow-sm mx-auto">
                    {(speedLeader.name || "م").trim().charAt(0)}
                  </div>
                )}
                <div className="absolute -bottom-2 -end-2 h-7 w-7 rounded-full bg-sky-600 text-white flex items-center justify-center shadow-sm border-2 border-white">
                  <Zap className="h-3.5 w-3.5" />
                </div>
              </div>

              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#0F172A]">
                  {speedLeader.name || "بطل السرعة"}
                </h3>
                {speedLeader.customTitle && (
                  <span className="inline-block rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-2.5 py-0.5 text-[11px] font-bold text-[#0D9488]">
                    {speedLeader.customTitle}
                  </span>
                )}
                <div className="mt-1.5 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-900 text-xs font-bold">
                  <span>أسرع إنجاز:</span>
                  <span className="text-sky-700 font-black tabular-nums">
                    {speedLeader.fastestCompletionTime} دقيقة
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[#E2E8F0]">
                <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="text-[11px] text-[#475569] block">
                    إجمالي النقاط
                  </span>
                  <span className="text-sm font-black text-[#0D9488] tabular-nums">
                    {speedLeader.xp} نقطة
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="text-[11px] text-[#475569] block">
                    الساعات المعتمدة
                  </span>
                  <span className="text-sm font-black text-[#0F172A] tabular-nums">
                    {speedLeader.totalVerifiedHours.toFixed(1)} س
                  </span>
                </div>
              </div>

              {speedLeader.portfolioSlug && (
                <Link
                  href={`/p/${speedLeader.portfolioSlug}`}
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D9488] hover:text-[#0F766E] hover:underline"
                >
                  <span>معاينة السجل الميداني</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-[#64748B]">
              لم تُسجّل بعد مهام سريعة مكتملة في هذا الفريق.
            </div>
          )}
        </div>

        {/* 3. Streak Master */}
        <div className="rounded-2xl bg-white border border-teal-200 p-6 shadow-xs flex flex-col justify-between space-y-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F0FDFA] text-[#0D9488] text-xs font-bold border border-[#CCFBF1]">
              <Flame className="h-4 w-4 text-[#0D9488]" />
              <span>سلسلة الإنجاز</span>
            </span>
            <span className="p-1.5 rounded-lg bg-[#F0FDFA] text-[#0D9488]">
              <Flame className="h-4 w-4" />
            </span>
          </div>

          {streakLeader ? (
            <div className="space-y-4 text-center">
              <div className="relative inline-block mx-auto">
                {streakLeader.avatarUrl ? (
                  <img
                    src={streakLeader.avatarUrl}
                    alt={streakLeader.name || "بطل سلسلة الإنجاز"}
                    className="h-20 w-20 rounded-2xl object-cover ring-4 ring-[#CCFBF1] shadow-sm mx-auto bg-white"
                  />
                ) : (
                  <div className="h-20 w-20 rounded-2xl bg-[#0D9488] text-white font-black text-2xl flex items-center justify-center ring-4 ring-[#CCFBF1] shadow-sm mx-auto">
                    {(streakLeader.name || "م").trim().charAt(0)}
                  </div>
                )}
                <div className="absolute -bottom-2 -end-2 h-7 w-7 rounded-full bg-[#0D9488] text-white flex items-center justify-center shadow-sm border-2 border-white">
                  <Flame className="h-3.5 w-3.5" />
                </div>
              </div>

              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#0F172A]">
                  {streakLeader.name || "بطل الالتزام"}
                </h3>
                {streakLeader.customTitle && (
                  <span className="inline-block rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-2.5 py-0.5 text-[11px] font-bold text-[#0D9488]">
                    {streakLeader.customTitle}
                  </span>
                )}
                <div className="mt-1.5 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] text-[#0F766E] text-xs font-bold">
                  <span>سلسلة نشطة:</span>
                  <span className="font-black tabular-nums">
                    {streakLeader.currentStreak} مهام متتالية
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[#E2E8F0]">
                <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="text-[11px] text-[#475569] block">
                    تسليمات في الموعد
                  </span>
                  <span className="text-sm font-black text-[#0D9488] tabular-nums">
                    {streakLeader.timelySubmissions} مهمة
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="text-[11px] text-[#475569] block">
                    أعلى سلسلة
                  </span>
                  <span className="text-sm font-black text-[#0F172A] tabular-nums">
                    {streakLeader.maxStreak} مهام
                  </span>
                </div>
              </div>

              {streakLeader.portfolioSlug && (
                <Link
                  href={`/p/${streakLeader.portfolioSlug}`}
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D9488] hover:text-[#0F766E] hover:underline"
                >
                  <span>معاينة السجل الميداني</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-[#64748B]">
              حافظ على إنجاز المهام في مواعيدها لتتصدر سلاسل الإنجاز.
            </div>
          )}
        </div>
      </div>

      {/* Live Current Month Team Leaderboard */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488] shrink-0">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
                الترتيب المباشر للشهر الحالي ({currentMonthLabel})
              </h2>
              <p className="text-xs text-[#475569]">
                نقاط الخبرة والساعات المعتمدة المكتسبة داخل الفريق هذا الشهر مع
                سلاسل الالتزام
              </p>
            </div>
          </div>

          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569] self-start sm:self-auto tabular-nums">
            {currentMonthLeaderboard.length} عضو نشط
          </span>
        </div>

        {currentMonthLeaderboard.length === 0 ? (
          <div className="py-14 text-center text-xs text-[#64748B]">
            لا توجد نقاط مسجلة هذا الشهر بعد. عند اعتماد المهام والمشاريع تظهر
            التصنيفات تلقائياً.
          </div>
        ) : (
          <>
            {/* Mobile Stacked Cards (< md) */}
            <div className="md:hidden space-y-3">
              {currentMonthLeaderboard.map((u, idx) => {
                const rank = idx + 1;
                return (
                  <div
                    key={u.userId}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="inline-flex items-center justify-center h-7 w-7 rounded-full bg-white border border-[#E2E8F0] text-[#0F172A] font-black text-xs shrink-0 tabular-nums">
                          {rank}
                        </span>
                        <div className="min-w-0">
                          <span className="font-bold text-[#0F172A] block text-sm truncate">
                            {u.name || "عضو متميز"}
                          </span>
                          {u.customTitle && (
                            <span className="inline-block rounded-full bg-white border border-[#E2E8F0] px-2 py-0.5 text-[10px] font-semibold text-[#0D9488] mt-0.5">
                              {u.customTitle}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#F0FDFA] text-[#0D9488] border border-[#CCFBF1] font-bold text-xs shrink-0 tabular-nums">
                        {u.monthPoints} نقطة
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] pt-2 border-t border-[#E2E8F0]">
                      <div className="flex items-center gap-3 tabular-nums">
                        <span>{u.monthHours.toFixed(1)} س هذا الشهر</span>
                        {u.currentStreak > 0 && (
                          <span className="inline-flex items-center gap-1 text-[#0D9488] font-semibold">
                            <Flame className="h-3.5 w-3.5" />
                            <span>{u.currentStreak}</span>
                          </span>
                        )}
                      </div>
                      {u.portfolioSlug ? (
                        <Link
                          href={`/p/${u.portfolioSlug}`}
                          prefetch={false}
                          className="inline-flex items-center gap-1 font-semibold text-[#0D9488] hover:underline"
                        >
                          <span>عرض الجواز</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      ) : (
                        <span className="text-[#94A3B8]">—</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop & Tablet Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="min-w-full divide-y divide-[#E2E8F0] text-start text-xs">
                <thead className="bg-[#F8FAFC] text-[#475569] font-bold text-[11px]">
                  <tr>
                    <th className="px-4 py-3 text-center w-16">الترتيب</th>
                    <th className="px-4 py-3">{terms.volunteerWithDef}</th>
                    <th className="px-4 py-3 text-center">سلسلة الالتزام</th>
                    <th className="px-4 py-3 text-center">ساعات الشهر</th>
                    <th className="px-4 py-3 text-center">نقاط الشهر</th>
                    <th className="px-4 py-3 text-end">الملف العام</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {currentMonthLeaderboard.map((u, idx) => {
                    const rank = idx + 1;
                    const rankBadge =
                      rank === 1 ? (
                        <span className="inline-flex items-center justify-center h-7 w-7 rounded-full bg-amber-100 text-amber-800 font-black text-xs">
                          1
                        </span>
                      ) : rank === 2 ? (
                        <span className="inline-flex items-center justify-center h-7 w-7 rounded-full bg-slate-200 text-slate-800 font-black text-xs">
                          2
                        </span>
                      ) : rank === 3 ? (
                        <span className="inline-flex items-center justify-center h-7 w-7 rounded-full bg-amber-50 text-amber-900 font-black text-xs border border-amber-300">
                          3
                        </span>
                      ) : (
                        <span className="text-[#64748B] font-semibold text-xs tabular-nums">
                          #{rank}
                        </span>
                      );

                    return (
                      <tr
                        key={u.userId}
                        className="hover:bg-[#F8FAFC] transition-colors"
                      >
                        <td className="px-4 py-3.5 text-center font-bold text-sm">
                          {rankBadge}
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            {u.avatarUrl ? (
                              <img
                                src={u.avatarUrl}
                                alt={u.name || terms.volunteerWithDef}
                                className="h-9 w-9 rounded-xl object-cover ring-1 ring-[#E2E8F0] shrink-0"
                              />
                            ) : (
                              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488] font-bold text-xs shrink-0">
                                {(u.name || "م").trim().charAt(0)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-[#0F172A] text-xs">
                                  {u.name || "عضو متميز"}
                                </span>
                                {u.customTitle && (
                                  <span className="inline-block rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-2 py-0.5 text-[10px] font-bold text-[#0D9488]">
                                    {u.customTitle}
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] text-[#64748B] block tabular-nums">
                                الرصيد التراكمي: {u.xp} نقطة •{" "}
                                {u.totalVerifiedHours.toFixed(1)} س
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 text-center">
                          {u.currentStreak > 0 ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F0FDFA] text-[#0D9488] text-[11px] font-bold border border-[#CCFBF1] tabular-nums">
                              <Flame className="h-3.5 w-3.5 text-[#0D9488]" />
                              <span>{u.currentStreak} مهام متتالية</span>
                            </span>
                          ) : (
                            <span className="text-[#94A3B8]">—</span>
                          )}
                        </td>

                        <td className="px-4 py-3.5 text-center font-bold text-[#0F172A] tabular-nums">
                          {u.monthHours.toFixed(1)} س
                        </td>

                        <td className="px-4 py-3.5 text-center">
                          <span className="inline-block px-3 py-1 rounded-xl bg-[#F0FDFA] text-[#0D9488] border border-[#CCFBF1] font-bold text-xs tabular-nums">
                            {u.monthPoints} نقطة
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-end">
                          {u.portfolioSlug ? (
                            <Link
                              href={`/p/${u.portfolioSlug}`}
                              prefetch={false}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#0D9488] hover:text-[#0D9488] text-[#0F172A] text-xs font-semibold transition-colors"
                            >
                              <span>الجواز</span>
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                          ) : (
                            <span className="text-[#94A3B8] text-[11px]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Past Monthly Winners */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 border border-amber-200 text-amber-600 shrink-0">
              <Medal className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
                سجل الفائزين السابقين بلقب {terms.memberOfMonthTitle}
              </h2>
              <p className="text-xs text-[#475569]">
                التكريمات الشهرية المعتمدة رسمياً على مستوى هذا الفريق
              </p>
            </div>
          </div>
        </div>

        {pastWinners.length === 0 ? (
          <div className="py-10 text-center rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] text-xs text-[#64748B]">
            لم تتوج دورات شهرية سابقة بعد. يتم اختيار الفائز تلقائياً في بداية
            كل شهر ميلادي بناءً على النقاط المعتمدة.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {pastWinners.map((winner) => (
              <article
                key={winner.id}
                className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                    <Award className="h-3.5 w-3.5 text-amber-600" />
                    <span>{formatArabicMonthYear(winner.month, winner.year)}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>معتمد</span>
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {winner.user.avatarUrl ? (
                    <img
                      src={winner.user.avatarUrl}
                      alt={winner.user.name || terms.memberOfMonthTitle}
                      className="h-11 w-11 rounded-xl object-cover border border-[#E2E8F0] bg-white shrink-0"
                    />
                  ) : (
                    <div className="h-11 w-11 rounded-xl bg-amber-500 text-white font-bold text-sm flex items-center justify-center shrink-0">
                      {(winner.user.name || "م").trim().charAt(0)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#0F172A] truncate">
                      {winner.user.name || "بطل الشهر"}
                    </h3>
                    {winner.user.customTitle && (
                      <span className="inline-block rounded-full bg-white border border-[#E2E8F0] px-2 py-0.5 text-[10px] font-semibold text-[#0D9488] mt-0.5">
                        {winner.user.customTitle}
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#475569] tabular-nums">
                  <span className="font-bold text-[#0D9488]">
                    {winner.pointsEarned} نقطة • {winner.hoursEarned.toFixed(1)} س
                  </span>
                  {winner.user.portfolioSlug && (
                    <Link
                      href={`/p/${winner.user.portfolioSlug}`}
                      prefetch={false}
                      className="font-bold text-[#0D9488] hover:underline inline-flex items-center gap-1"
                    >
                      <span>الجواز</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
