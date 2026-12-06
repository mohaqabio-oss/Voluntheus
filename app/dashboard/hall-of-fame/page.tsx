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
} from "lucide-react";
import { getHallOfFameData } from "@/lib/actions/hall-of-fame";

export const metadata: Metadata = {
  title: "لوحة الشرف والتميز | فولنثيوس",
  description:
    "تكريم أبطال العمل الميداني وأعلى المتطوعين إنجازاً ونقاط خبرة في فولنثيوس.",
};

export default async function HallOfFamePage() {
  const { data } = await getHallOfFameData();
  const { monthLeader, speedLeader, streakLeader, topXpUsers } = data;

  return (
    <div className="space-y-6 pb-8" dir="rtl">
      {/* Calm Executive Header Card */}
      <div className="rounded-2xl bg-white p-6 md:p-8 shadow-sm border border-[#E2E8F0]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              <span>منصة التكريم الشرفي المعتمدة</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-[#0F172A]">
              لوحة الشرف ورواد التأثير
            </h1>
            <p className="text-sm text-[#475569] leading-relaxed">
              تكريم استثنائي للمتطوعين والباحثين الأكثر التزاماً وتأثيراً
              ميدانياً. يُحدَّث التكريم شهرياً ويُوثَّق تلقائياً في جواز التطوع
              الرقمي.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start md:self-center">
            <div className="px-5 py-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] text-center min-w-[125px]">
              <span className="text-[11px] font-semibold text-[#475569] block">
                المكرّمون
              </span>
              <span className="text-2xl font-black text-[#0D9488] tabular-nums">
                {topXpUsers.length}
              </span>
              <span className="text-[11px] text-[#64748B] block">
                رائد ميداني
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Podium Cards: Month Leader, Speed Leader, Streak Master */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* 1. Month Leader */}
        <div className="rounded-2xl bg-white border border-amber-200 p-6 shadow-xs flex flex-col justify-between space-y-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-bold border border-amber-200">
              <Crown className="h-4 w-4 text-amber-600" />
              <span>متطوع الشهر</span>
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
                    alt={monthLeader.name || "متطوع الشهر"}
                    className="h-20 w-20 rounded-2xl object-cover ring-4 ring-amber-200 shadow-sm mx-auto bg-white"
                  />
                ) : (
                  <div className="h-20 w-20 rounded-2xl bg-amber-500 text-white font-black text-2xl flex items-center justify-center ring-4 ring-amber-200 shadow-sm mx-auto">
                    {(monthLeader.name || "م").substring(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="absolute -bottom-2 -end-2 h-7 w-7 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-sm border-2 border-white">
                  <Trophy className="h-3.5 w-3.5" />
                </div>
              </div>

              <div>
                <h3 className="text-base font-bold text-[#0F172A]">
                  {monthLeader.name || "بطل متميز"}
                </h3>
                <p className="text-xs text-amber-700 font-medium">
                  {monthLeader.activeOrganizationTitle || "المتطوع الأكثر تميزاً"}
                </p>
                {monthLeader.memberOfMonthCount > 0 && (
                  <span className="inline-block text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full mt-1.5">
                    حاز اللقب ×{monthLeader.memberOfMonthCount} مرات
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[#E2E8F0]">
                <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="text-[11px] text-[#475569] block">
                    نقاط الخبرة
                  </span>
                  <span className="text-sm font-black text-[#0D9488] tabular-nums">
                    {monthLeader.xp} نقطة
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="text-[11px] text-[#475569] block">
                    الساعات المعتمدة
                  </span>
                  <span className="text-sm font-black text-[#0F172A] tabular-nums">
                    {monthLeader.totalVerifiedHours.toFixed(1)} س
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
              سيتم تتويج بطل الشهر قريباً عند اكتمال جولة التقييم الدورية.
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
                    {(speedLeader.name || "م").substring(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="absolute -bottom-2 -end-2 h-7 w-7 rounded-full bg-sky-600 text-white flex items-center justify-center shadow-sm border-2 border-white">
                  <Zap className="h-3.5 w-3.5" />
                </div>
              </div>

              <div>
                <h3 className="text-base font-bold text-[#0F172A]">
                  {speedLeader.name || "بطل السرعة"}
                </h3>
                <p className="text-xs text-sky-700 font-medium">
                  {speedLeader.activeOrganizationTitle ||
                    "الاستجابة الميدانية القياسية"}
                </p>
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
                    نقاط الخبرة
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
              لم تُسجّل بعد مهام قياسية سريعة هذا الشهر.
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
                    {(streakLeader.name || "م").substring(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="absolute -bottom-2 -end-2 h-7 w-7 rounded-full bg-[#0D9488] text-white flex items-center justify-center shadow-sm border-2 border-white">
                  <Flame className="h-3.5 w-3.5" />
                </div>
              </div>

              <div>
                <h3 className="text-base font-bold text-[#0F172A]">
                  {streakLeader.name || "بطل الالتزام"}
                </h3>
                <p className="text-xs text-[#0D9488] font-medium">
                  الاستمرارية والالتزام بالمواعيد
                </p>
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
                    أعلى سلسلة سابقة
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
              حافظ على إنجاز المهام المتتالية لتتصدر منصة سلاسل الإنجاز.
            </div>
          )}
        </div>
      </div>

      {/* Historical Top XP Leaderboard */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 border border-amber-200 text-amber-600 shrink-0">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
                الترتيب التاريخي لنقاط الخبرة
              </h2>
              <p className="text-xs text-[#475569]">
                قائمة الرواد المتميزين الأكثر مساهمة واكتساباً لنقاط الأثر
                الميداني
              </p>
            </div>
          </div>

          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569] self-start sm:self-auto">
            أفضل {topXpUsers.length} متطوع
          </span>
        </div>

        {topXpUsers.length === 0 ? (
          <div className="py-14 text-center text-xs text-[#64748B]">
            لا توجد نقاط مسجلة بعد. عند اعتماد المهام والمشاريع تظهر التصنيفات
            تلقائياً.
          </div>
        ) : (
          <>
            {/* Mobile Stacked Cards (< md) */}
            <div className="md:hidden space-y-3">
              {topXpUsers.map((u, idx) => {
                const rank = idx + 1;
                return (
                  <div
                    key={u.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="inline-flex items-center justify-center h-7 w-7 rounded-full bg-white border border-[#E2E8F0] text-[#0F172A] font-black text-xs shrink-0">
                          {rank}
                        </span>
                        <div className="min-w-0">
                          <span className="font-bold text-[#0F172A] block text-sm truncate">
                            {u.name || "متطوع متميز"}
                          </span>
                          <span className="text-[11px] text-[#475569] block truncate">
                            {u.email}
                          </span>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#F0FDFA] text-[#0D9488] border border-[#CCFBF1] font-bold text-xs shrink-0 tabular-nums">
                        {u.xp} نقطة
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-[#475569] pt-2 border-t border-[#E2E8F0]">
                      <span>{u.totalVerifiedHours.toFixed(1)} ساعة معتمدة</span>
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
                    <th className="px-4 py-3 text-center w-16">الرتبة</th>
                    <th className="px-4 py-3">المتطوع</th>
                    <th className="px-4 py-3">أوسمة الشرف</th>
                    <th className="px-4 py-3 text-center">الساعات المعتمدة</th>
                    <th className="px-4 py-3 text-center">نقاط الخبرة</th>
                    <th className="px-4 py-3 text-end">الملف العام</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {topXpUsers.map((u, idx) => {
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
                        key={u.id}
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
                                alt={u.name || "صورة المتطوع"}
                                className="h-9 w-9 rounded-xl object-cover ring-1 ring-[#E2E8F0] shrink-0"
                              />
                            ) : (
                              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488] font-bold text-xs shrink-0">
                                {(u.name || "م").substring(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <span className="font-bold text-[#0F172A] block text-xs">
                                {u.name || "متطوع متميز"}
                              </span>
                              <span className="text-[11px] text-[#64748B] block">
                                {u.email}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {u.memberOfMonthCount > 0 && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 text-[10px] font-bold border border-amber-200">
                                <Trophy className="h-3 w-3 text-amber-600" />
                                <span>متطوع الشهر ×{u.memberOfMonthCount}</span>
                              </span>
                            )}
                            {u.currentStreak >= 3 && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F0FDFA] text-[#0D9488] text-[10px] font-bold border border-[#CCFBF1]">
                                <Flame className="h-3 w-3 text-[#0D9488]" />
                                <span>{u.currentStreak} مهام متتالية</span>
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 text-center font-bold text-[#0F172A] tabular-nums">
                          {u.totalVerifiedHours.toFixed(1)} س
                        </td>

                        <td className="px-4 py-3.5 text-center">
                          <span className="inline-block px-3 py-1 rounded-xl bg-[#F0FDFA] text-[#0D9488] border border-[#CCFBF1] font-bold text-xs tabular-nums">
                            {u.xp} نقطة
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
    </div>
  );
}
