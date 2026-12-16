"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Landmark,
  MapPin,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { OversightDashboardPayload } from "@/lib/actions/oversight";
import { formatArabicMonthYear } from "@/lib/arabic-labels";

interface OversightDashboardClientProps {
  data: OversightDashboardPayload;
}

export function OversightDashboardClient({
  data,
}: OversightDashboardClientProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [governorateFilter, setGovernorateFilter] = useState("ALL");
  const [activityFilter, setActivityFilter] = useState("ALL");

  const governorates = useMemo(() => {
    const set = new Set<string>();
    for (const t of data.teams) {
      if (t.governorate) set.add(t.governorate);
    }
    return Array.from(set).sort();
  }, [data.teams]);

  const filteredTeams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.teams.filter((t) => {
      const matchesQ =
        !q ||
        t.name.toLowerCase().includes(q) ||
        (t.governorate || "").toLowerCase().includes(q) ||
        (t.officialRegNumber || "").toLowerCase().includes(q);
      const matchesType = typeFilter === "ALL" || t.teamType === typeFilter;
      const matchesGov =
        governorateFilter === "ALL" || t.governorate === governorateFilter;
      const matchesActivity =
        activityFilter === "ALL" ||
        (activityFilter === "ACTIVE" && t.isActiveThisMonth) ||
        (activityFilter === "INACTIVE" && !t.isActiveThisMonth);

      return matchesQ && matchesType && matchesGov && matchesActivity;
    });
  }, [data.teams, searchQuery, typeFilter, governorateFilter, activityFilter]);

  const monthLabel = formatArabicMonthYear(
    data.currentMonth,
    data.currentYear
  );

  if (!data.entity) {
    return (
      <div
        dir="rtl"
        className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center space-y-3"
      >
        <Landmark className="h-10 w-10 text-[#0D9488] mx-auto" />
        <h1 className="text-lg font-bold text-[#0F172A]">
          لا توجد جهة رقابية مسجلة بعد
        </h1>
        <p className="text-xs text-[#475569] max-w-md mx-auto leading-relaxed">
          يمكن لمدير النظام العام إنشاء الجهات الراعية وربط الفرق والمشرفين من
          خلال تبويب «الجهات الراعية والرقابة» في إعدادات النظام.
        </p>
        {data.isMasterAdmin && (
          <Link
            href="/dashboard/admin/settings"
            prefetch={false}
            className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] px-5 py-2 text-xs font-bold text-white"
          >
            <span>الانتقال إلى إعدادات الجهات</span>
          </Link>
        )}
      </div>
    );
  }

  return (
    <div dir="rtl" className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-7 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-3 py-0.5 text-xs font-bold text-[#0D9488]">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>بوابة الإشراف والرقابة الرسمية</span>
              </span>
              <span className="inline-flex items-center rounded-full bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-0.5 text-xs font-semibold text-[#475569]">
                دورة {monthLabel}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
              {data.entity.name}
            </h1>
            {data.entity.description && (
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                {data.entity.description}
              </p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            {data.entities.length > 1 && (
              <select
                aria-label="اختيار الجهة الرقابية"
                value={data.entity.id}
                onChange={(e) =>
                  router.push(`/oversight?entityId=${e.target.value}`)
                }
                className="min-h-[44px] rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-bold text-[#0F172A]"
              >
                {data.entities.map((ent) => (
                  <option key={ent.id} value={ent.id}>
                    {ent.name}
                  </option>
                ))}
              </select>
            )}

            <Link
              href={`/oversight/report?entityId=${data.entity.id}&month=${data.currentMonth}&year=${data.currentYear}`}
              prefetch={false}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors"
            >
              <FileText className="h-4 w-4" />
              <span>إصدار التقرير الشهري الرسمي</span>
            </Link>
          </div>
        </div>
      </section>

      {/* KPI Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#475569]">
            <span>إجمالي الفرق المرتبطة</span>
            <Building2 className="h-4 w-4 text-[#0D9488]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#0F172A] tabular-nums">
            {data.kpis.totalTeams}
          </p>
          <span className="text-[11px] text-[#64748B] block">
            فريق علمي وتطوعي مسجل
          </span>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#475569]">
            <span>الفرق النشطة هذا الشهر</span>
            <Activity className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-emerald-700 tabular-nums">
            {data.kpis.activeTeamsThisMonth}
          </p>
          <span className="text-[11px] text-[#64748B] block">
            حققت منجزات موثقة في {monthLabel}
          </span>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#475569]">
            <span>إجمالي الساعات الموثقة</span>
            <Clock className="h-4 w-4 text-[#0D9488]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#0D9488] tabular-nums">
            {data.kpis.totalVerifiedHours.toFixed(1)}
          </p>
          <span className="text-[11px] text-[#64748B] block">
            ساعة عمل وبحث معتمدة
          </span>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#475569]">
            <span>المشاريع والفعاليات</span>
            <Briefcase className="h-4 w-4 text-[#0D9488]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#0F172A] tabular-nums">
            {data.kpis.totalProjectsAndEvents}
          </p>
          <span className="text-[11px] text-[#64748B] block">
            مبادرة ومشروع وورشة موثقة
          </span>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="absolute start-3 top-3 h-4 w-4 text-[#64748B]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث باسم الفريق أو المحافظة أو رقم التسجيل..."
            className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] ps-9 pe-3 py-2 text-xs text-[#0F172A] focus:outline-none focus:border-[#0D9488]"
          />
        </div>

        <select
          aria-label="تصفية حسب نوع الفريق"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="min-h-[42px] rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#0F172A]"
        >
          <option value="ALL">جميع التصنيفات (علمي / تطوعي)</option>
          <option value="SCIENTIFIC">فريق علمي وبحثي</option>
          <option value="VOLUNTEER">فريق تطوعي</option>
          <option value="ACADEMIC">فريق أكاديمي</option>
          <option value="COMMUNITY">فريق مجتمعي</option>
        </select>

        <select
          aria-label="تصفية حسب المحافظة"
          value={governorateFilter}
          onChange={(e) => setGovernorateFilter(e.target.value)}
          className="min-h-[42px] rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#0F172A]"
        >
          <option value="ALL">جميع المحافظات</option>
          {governorates.map((gov) => (
            <option key={gov} value={gov}>
              {gov}
            </option>
          ))}
        </select>

        <select
          aria-label="تصفية حسب حالة النشاط"
          value={activityFilter}
          onChange={(e) => setActivityFilter(e.target.value)}
          className="min-h-[42px] rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#0F172A]"
        >
          <option value="ALL">كل حالات النشاط</option>
          <option value="ACTIVE">نشط هذا الشهر</option>
          <option value="INACTIVE">خامل هذا الشهر</option>
        </select>
      </section>

      {/* Affiliated Teams Directory */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
            الفرق المرتبطة بالجهة ({filteredTeams.length})
          </h2>
        </div>

        {filteredTeams.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center text-xs text-[#64748B]">
            لا توجد فرق مطابقة لمعايير التصفية الحالية.
          </div>
        ) : (
          <>
            {/* Mobile Stacked Cards (< md) */}
            <div className="md:hidden space-y-3">
              {filteredTeams.map((team) => (
                <article
                  key={team.id}
                  className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-sm font-bold text-[#0F172A] truncate">
                          {team.name}
                        </h3>
                        {team.isOfficiallyVerified && (
                          <CheckCircle2 className="h-4 w-4 text-[#0D9488] shrink-0" />
                        )}
                      </div>
                      <span className="inline-block rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-2.5 py-0.5 text-[10px] font-bold text-[#0D9488]">
                        {team.teamTypeBadge}
                      </span>
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold shrink-0 ${
                        team.isActiveThisMonth
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-slate-100 text-[#64748B] border border-[#E2E8F0]"
                      }`}
                    >
                      {team.isActiveThisMonth ? "نشط" : "خامل"}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-2.5">
                      <span className="text-[10px] text-[#64748B] block">
                        المحافظة
                      </span>
                      <span className="font-bold text-[#0F172A]">
                        {team.governorate || "غير محددة"}
                      </span>
                    </div>
                    <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-2.5">
                      <span className="text-[10px] text-[#64748B] block">
                        الأعضاء النشطون
                      </span>
                      <span className="font-bold text-[#0F172A] tabular-nums">
                        {team.activeMembersThisMonth} / {team.totalMembersCount}
                      </span>
                    </div>
                    <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-2.5">
                      <span className="text-[10px] text-[#64748B] block">
                        ساعات الشهر
                      </span>
                      <span className="font-bold text-[#0D9488] tabular-nums">
                        {team.monthVerifiedHours.toFixed(1)} س
                      </span>
                    </div>
                    <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-2.5">
                      <span className="text-[10px] text-[#64748B] block">
                        الالتزام والمشاريع
                      </span>
                      <span className="font-bold text-[#0F172A] tabular-nums">
                        {team.onTimeRatePercent !== null
                          ? `${team.onTimeRatePercent}%`
                          : "—"}{" "}
                        • {team.projectsAndEventsCount} مشروع
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
                    <Link
                      href={`/teams/${team.slug}`}
                      prefetch={false}
                      className="min-h-[38px] inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A]"
                    >
                      <span>الملف العام</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                    <Link
                      href={`/oversight/report?entityId=${data.entity!.id}&teamId=${team.id}&month=${data.currentMonth}&year=${data.currentYear}`}
                      prefetch={false}
                      className="min-h-[38px] inline-flex items-center gap-1 rounded-xl bg-[#0D9488] px-3 py-1.5 text-xs font-bold text-white"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>التقرير</span>
                    </Link>
                  </div>
                </article>
              ))}
            </div>

            {/* Desktop / Tablet Table (md+) */}
            <div className="hidden md:block rounded-2xl border border-[#E2E8F0] bg-white shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[#E2E8F0] text-start text-xs">
                  <thead className="bg-[#F8FAFC] text-[#475569] font-bold text-[11px]">
                    <tr>
                      <th className="px-4 py-3">اسم الفريق</th>
                      <th className="px-4 py-3">النوع</th>
                      <th className="px-4 py-3">المحافظة</th>
                      <th className="px-4 py-3 text-center">الأعضاء النشطون</th>
                      <th className="px-4 py-3 text-center">ساعات الشهر</th>
                      <th className="px-4 py-3 text-center">المشاريع</th>
                      <th className="px-4 py-3 text-center">نسبة الالتزام</th>
                      <th className="px-4 py-3 text-center">الحالة</th>
                      <th className="px-4 py-3 text-end">عرض وتصدير</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {filteredTeams.map((team) => (
                      <tr
                        key={team.id}
                        className="hover:bg-[#F8FAFC] transition-colors"
                      >
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#0F172A]">
                              {team.name}
                            </span>
                            {team.isOfficiallyVerified && (
                              <span
                                title="فريق معتمد رسمياً"
                                className="inline-flex items-center text-[#0D9488]"
                              >
                                <CheckCircle2 className="h-4 w-4" />
                              </span>
                            )}
                          </div>
                          {team.officialRegNumber && (
                            <span className="text-[10px] text-[#64748B] block mt-0.5">
                              رقم التسجيل:{" "}
                              <span dir="ltr">{team.officialRegNumber}</span>
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className="inline-block rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-2.5 py-0.5 text-[11px] font-semibold text-[#0D9488]">
                            {team.teamTypeBadge}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-[#475569]">
                          {team.governorate ? (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-[#0D9488]" />
                              <span>{team.governorate}</span>
                            </span>
                          ) : (
                            <span className="text-[#94A3B8]">—</span>
                          )}
                        </td>

                        <td className="px-4 py-3.5 text-center tabular-nums">
                          <span className="inline-flex items-center gap-1 font-bold text-[#0F172A]">
                            <Users className="h-3.5 w-3.5 text-[#0D9488]" />
                            <span>
                              {team.activeMembersThisMonth} /{" "}
                              {team.totalMembersCount}
                            </span>
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-center font-bold text-[#0D9488] tabular-nums">
                          {team.monthVerifiedHours.toFixed(1)} س
                        </td>

                        <td className="px-4 py-3.5 text-center font-bold text-[#0F172A] tabular-nums">
                          {team.projectsAndEventsCount}
                        </td>

                        <td className="px-4 py-3.5 text-center font-bold tabular-nums text-[#0F172A]">
                          {team.onTimeRatePercent !== null
                            ? `${team.onTimeRatePercent}%`
                            : "—"}
                        </td>

                        <td className="px-4 py-3.5 text-center whitespace-nowrap">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              team.isActiveThisMonth
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-slate-100 text-[#64748B] border border-[#E2E8F0]"
                            }`}
                          >
                            {team.isActiveThisMonth ? "نشط" : "خامل"}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-end whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={`/oversight/report?entityId=${data.entity!.id}&teamId=${team.id}&month=${data.currentMonth}&year=${data.currentYear}`}
                              prefetch={false}
                              className="px-2.5 py-1.5 rounded-lg bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488] hover:bg-[#0D9488] hover:text-white text-xs font-bold transition-colors"
                            >
                              تقرير الشهر
                            </Link>
                            <Link
                              href={`/teams/${team.slug}`}
                              prefetch={false}
                              className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:border-[#0D9488] hover:text-[#0D9488] text-xs font-semibold text-[#0F172A]"
                            >
                              العرض العام
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
