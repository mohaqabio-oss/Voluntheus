"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Users,
  Building2,
  Clock,
  AlertTriangle,
  Award,
  CheckCircle2,
  ArrowLeft,
  Send,
  Calendar,
  Sparkles,
  ExternalLink,
  ShieldAlert,
  FileCheck,
  FileText,
  Plus,
  Trophy,
} from "lucide-react";
import type { RoleView, ShellTeamSummary, ShellUserSummary } from "@/components/layout/nav-config";
import { getTeamPassportData } from "@/lib/actions/teams";
import { approveSubmission } from "@/lib/actions/tasks";
import { DisputeResolutionModal } from "@/components/tasks/dispute-resolution-modal";
import { SubmitWorkModal } from "@/components/tasks/submit-work-modal";
import { TelegramConnectBanner } from "@/components/telegram/telegram-connect-banner";
import { WeeklyReportModal } from "@/components/reports/weekly-report-modal";
import { TeamPassportModal } from "@/components/portfolio/team-passport-modal";
import { getTaskStatusLabel, getTaskStatusStyle, formatArabicDate } from "@/lib/arabic-labels";

interface CommandCenterClientProps {
  role: RoleView;
  user: ShellUserSummary;
  activeTeam: ShellTeamSummary | null;
  masterData: any | null;
  teamData: any | null;
  volunteerData: any | null;
}

export function CommandCenterClient({
  role,
  user,
  activeTeam,
  masterData,
  teamData,
  volunteerData,
}: CommandCenterClientProps) {
  const router = useRouter();
  const [selectedDispute, setSelectedDispute] = useState<any | null>(null);
  const [selectedTaskForSubmit, setSelectedTaskForSubmit] = useState<any | null>(null);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [showWeeklyReport, setShowWeeklyReport] = useState(false);
  const [showTeamPassport, setShowTeamPassport] = useState(false);
  const [teamPassportData, setTeamPassportData] = useState<any>(null);

  const handleOpenTeamPassport = async () => {
    if (activeTeam?.id) {
      const res = await getTeamPassportData(activeTeam.id);
      if (res.success && res.data) {
        setTeamPassportData(res.data);
      } else {
        setTeamPassportData(activeTeam);
      }
      setShowTeamPassport(true);
    }
  };

  const handleQuickApprove = async (sub: any) => {
    setApprovingId(sub.id);
    setActionError(null);
    const res = await approveSubmission({
      submissionId: sub.id,
      approvedHours: sub.submittedHours,
      reviewerFeedback: "تم الاعتماد السريع من مركز القيادة",
    });
    setApprovingId(null);
    if (!res.success) {
      setActionError(res.error || "تعذر اعتماد التسليم.");
      return;
    }
    router.refresh();
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Executive Header */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A]">
            {role === "MASTER_ADMIN" && "مركز قيادة المنصة والحوكمة العامة"}
            {role === "TEAM_ADMIN" &&
              `مركز القيادة • ${activeTeam?.name || "مساحة عمل الفريق"}`}
            {role === "VOLUNTEER" &&
              `أهلاً بك، ${volunteerData?.user?.name || user.name || "عضو الفريق"}`}
          </h1>
          <p className="text-xs sm:text-sm text-[#475569]">
            {role === "MASTER_ADMIN" &&
              "متابعة مؤشرات المنصة والفرق المسجلة والاعتراضات المفتوحة."}
            {role === "TEAM_ADMIN" &&
              "توزيع المهام، اعتماد ساعات العمل، ومتابعة جاهزية الفريق في مكان واحد."}
            {role === "VOLUNTEER" &&
              "تابع مهامك النشطة، سلّم إنجازاتك، وراقب ساعاتك الموثقة في جوازك الرقمي."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowWeeklyReport(true)}
            className="min-h-[42px] inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:border-[#0D9488] hover:text-[#0D9488] transition-colors cursor-pointer"
          >
            <FileText className="h-4 w-4 text-[#0D9488]" />
            <span>التقرير الأسبوعي</span>
          </button>

          {role === "VOLUNTEER" && (
            <Link
              href="/dashboard/tasks"
              prefetch={false}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#0F766E] transition-colors"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>مهامي والتوزيع</span>
            </Link>
          )}

          {role === "TEAM_ADMIN" && (
            <>
              <button
                type="button"
                onClick={handleOpenTeamPassport}
                className="min-h-[42px] inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:border-[#0D9488] hover:text-[#0D9488] transition-colors cursor-pointer"
              >
                <Building2 className="h-4 w-4 text-[#0D9488]" />
                <span>جواز الفريق</span>
              </button>

              <Link
                href="/dashboard/tasks?create=1"
                prefetch={false}
                className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#0F766E] transition-colors"
              >
                <Plus className="h-4 w-4" />
                <span>إنشاء مهمة جديدة</span>
              </Link>
            </>
          )}

          {role === "MASTER_ADMIN" && (
            <Link
              href="/dashboard/admin/settings"
              prefetch={false}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#0F766E] transition-colors"
            >
              <FileText className="h-4 w-4" />
              <span>إعدادات المنصة</span>
            </Link>
          )}
        </div>
      </div>

      {actionError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 flex items-center justify-between gap-2">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="font-bold underline cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      )}

      {/* Telegram Connect Banner */}
      <TelegramConnectBanner user={user} />

      {/* ================================================================= */}
      {/* 1. MASTER ADMIN VIEW                                              */}
      {/* ================================================================= */}
      {role === "MASTER_ADMIN" && masterData && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#475569]">
                  الفرق النشطة
                </span>
                <div className="p-2 rounded-xl bg-[#F0FDFA] text-[#0D9488]">
                  <Building2 className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
                  {masterData.totalTeams || 0}
                </span>
                <span className="text-[11px] font-semibold text-[#0D9488]">
                  فريق مسجل
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#475569]">
                  إجمالي الأعضاء
                </span>
                <div className="p-2 rounded-xl bg-[#F0FDFA] text-[#0D9488]">
                  <Users className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
                  {masterData.totalUsers || 0}
                </span>
                <span className="text-[11px] text-[#475569]">حساب نشط</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#475569]">
                  الساعات الموثقة
                </span>
                <div className="p-2 rounded-xl bg-[#F0FDFA] text-[#0D9488]">
                  <Award className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-bold text-[#0D9488] tabular-nums">
                  {Number(masterData.totalVerifiedHours || 0).toFixed(1)}
                </span>
                <span className="text-[11px] text-[#475569]">ساعة معتمدة</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#475569]">
                  اعتراضات مفتوحة
                </span>
                <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
                  <AlertTriangle className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
                  {masterData.openDisputes || 0}
                </span>
                <span className="text-[11px] font-semibold text-amber-700">
                  قيد المتابعة
                </span>
              </div>
            </div>
          </div>

          {/* Registered Organizations */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
            <div className="p-5 border-b border-[#E2E8F0] flex items-center justify-between bg-[#F8FAFC]">
              <h2 className="text-sm sm:text-base font-bold text-[#0F172A] flex items-center gap-2">
                <Building2 className="h-4 w-4 text-[#0D9488]" />
                <span>أحدث الفرق والمنظمات المسجلة</span>
              </h2>
              <span className="text-xs font-semibold text-[#475569] tabular-nums">
                {masterData.totalTeams || 0} فريق
              </span>
            </div>

            {!masterData.recentTeams || masterData.recentTeams.length === 0 ? (
              <div className="p-10 text-center text-xs text-[#64748B]">
                لا توجد فرق مسجلة حالياً.
              </div>
            ) : (
              <>
                {/* Mobile Cards (< md) */}
                <div className="md:hidden divide-y divide-[#E2E8F0]">
                  {masterData.recentTeams.map((org: any) => (
                    <div key={org.id} className="p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm text-[#0F172A] truncate">
                          {org.name}
                        </h3>
                        <p className="text-xs text-[#475569] mt-0.5">
                          {org._count?.initiatives || 0} مبادرات •{" "}
                          {org._count?.members || 0} عضو
                        </p>
                      </div>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0 ${
                          org.isVerified
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-amber-50 text-amber-800 border border-amber-200"
                        }`}
                      >
                        {org.isVerified ? "موثّق" : "قيد التدقيق"}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Desktop/Tablet Table (md+) */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="min-w-full divide-y divide-[#E2E8F0] text-start text-xs">
                    <thead className="bg-[#F8FAFC] text-[#475569] font-bold">
                      <tr>
                        <th className="px-5 py-3">اسم الفريق</th>
                        <th className="px-5 py-3 text-center">المبادرات</th>
                        <th className="px-5 py-3 text-center">الأعضاء</th>
                        <th className="px-5 py-3 text-end">حالة التوثيق</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {masterData.recentTeams.map((org: any) => (
                        <tr key={org.id} className="hover:bg-[#F8FAFC]">
                          <td className="px-5 py-3.5 font-bold text-[#0F172A]">
                            {org.name}
                          </td>
                          <td className="px-5 py-3.5 text-center text-[#475569] tabular-nums">
                            {org._count?.initiatives || 0}
                          </td>
                          <td className="px-5 py-3.5 text-center text-[#475569] tabular-nums">
                            {org._count?.members || 0}
                          </td>
                          <td className="px-5 py-3.5 text-end">
                            <span
                              className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                                org.isVerified
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-amber-50 text-amber-800 border border-amber-200"
                              }`}
                            >
                              {org.isVerified ? "موثّق" : "قيد التدقيق"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 2. TEAM ADMIN VIEW                                                */}
      {/* ================================================================= */}
      {role === "TEAM_ADMIN" && teamData && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#475569]">
                  المبادرات النشطة
                </span>
                <div className="p-2 rounded-xl bg-[#F0FDFA] text-[#0D9488]">
                  <Calendar className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
                  {teamData.activeInitiatives || 0}
                </span>
                <span className="text-[11px] text-[#475569]">مبادرة جارية</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#475569]">
                  المهام النشطة
                </span>
                <div className="p-2 rounded-xl bg-[#F0FDFA] text-[#0D9488]">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
                  {teamData.openTasks || 0}
                </span>
                <span className="text-[11px] font-semibold text-[#0D9488]">
                  قيد المتابعة
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#475569]">
                  بانتظار الاعتماد
                </span>
                <div className="p-2 rounded-xl bg-sky-50 text-sky-600">
                  <Clock className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-bold text-[#0D9488] tabular-nums">
                  {teamData.pendingApprovalsCount || 0}
                </span>
                <span className="text-[11px] text-[#475569] tabular-nums">
                  ({teamData.pendingHoursTotal || 0} ساعة)
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#475569]">
                  اعتراضات الساعات
                </span>
                <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
                  <AlertTriangle className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
                  {teamData.activeDisputesCount || 0}
                </span>
                <span className="text-[11px] font-semibold text-amber-700">
                  بحاجة للتحكيم
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Pending Submissions Queue */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
              <div className="p-5 border-b border-[#E2E8F0] flex items-center justify-between gap-3 bg-[#F8FAFC]">
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-[#0F172A] flex items-center gap-2">
                    <FileCheck className="h-4 w-4 text-[#0D9488]" />
                    <span>تسليمات بانتظار المراجعة والاعتماد</span>
                  </h2>
                  <p className="text-xs text-[#475569] mt-0.5">
                    اعتماد التسليم يوثّق الساعات تلقائياً في جواز المتطوع
                  </p>
                </div>
                <Link
                  href="/dashboard/reviews"
                  prefetch={false}
                  className="text-xs font-bold text-[#0D9488] hover:underline flex items-center gap-1 shrink-0"
                >
                  <span>عرض الكل</span>
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Link>
              </div>

              {!teamData.pendingSubmissions ||
              teamData.pendingSubmissions.length === 0 ? (
                <div className="p-10 text-center text-xs text-[#64748B]">
                  لا توجد تسليمات معلقة حالياً. جميع الأعمال تمت مراجعتها.
                </div>
              ) : (
                <div className="divide-y divide-[#E2E8F0]">
                  {teamData.pendingSubmissions.map((sub: any) => (
                    <div
                      key={sub.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FAFC] transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#0F172A] text-sm">
                            {sub.volunteer?.name || sub.volunteer?.email}
                          </span>
                          <span className="text-xs font-bold text-[#0D9488] bg-[#F0FDFA] border border-[#CCFBF1] px-2 py-0.5 rounded-full tabular-nums">
                            {sub.submittedHours} ساعة
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-[#0F172A] mt-1 truncate">
                          {sub.task?.title}
                        </p>
                        <p className="text-[11px] text-[#475569] mt-0.5">
                          {sub.task?.parentInitiative?.title ||
                            sub.task?.initiative ||
                            "مبادرة الفريق"}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleQuickApprove(sub)}
                          disabled={approvingId === sub.id}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#0D9488] text-white text-xs font-bold hover:bg-[#0F766E] transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          {approvingId === sub.id
                            ? "جارٍ الاعتماد..."
                            : "اعتماد وتوثيق"}
                        </button>
                        <Link
                          href={`/dashboard/tasks/${sub.taskId}`}
                          prefetch={false}
                          className="min-h-[38px] inline-flex items-center px-3 py-1.5 rounded-xl bg-white border border-[#E2E8F0] text-[#0F172A] text-xs font-semibold hover:bg-[#F8FAFC]"
                        >
                          التفاصيل
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Active Disputes Card */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                <h2 className="text-sm sm:text-base font-bold text-[#0F172A] flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-amber-600" />
                  <span>اعتراضات الساعات</span>
                </h2>
                <span className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full tabular-nums">
                  {teamData.activeDisputesCount || 0} مفتوح
                </span>
              </div>

              {!teamData.activeDisputes ||
              teamData.activeDisputes.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#64748B]">
                  لا توجد اعتراضات مفتوحة تحتاج إلى تحكيم.
                </div>
              ) : (
                <div className="space-y-3">
                  {teamData.activeDisputes.map((d: any) => (
                    <div
                      key={d.id}
                      className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/50 text-xs space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#0F172A] truncate">
                          {d.volunteer?.name || d.volunteer?.email}
                        </span>
                        <span className="text-[11px] text-amber-800 font-bold shrink-0 tabular-nums">
                          {d.submittedHours} س
                        </span>
                      </div>
                      <p className="text-[#0F172A] font-medium truncate">
                        {d.task?.title}
                      </p>
                      <p className="text-[#475569] line-clamp-2">
                        {d.disputeReason || "بدون تفاصيل إضافية"}
                      </p>
                      <button
                        type="button"
                        onClick={() => setSelectedDispute(d)}
                        className="w-full min-h-[38px] mt-1 py-1.5 rounded-xl bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        مراجعة وتحكيم الاعتراض
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 3. VOLUNTEER VIEW                                                 */}
      {/* ================================================================= */}
      {role === "VOLUNTEER" && volunteerData && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#475569]">
                  الساعات المعتمدة
                </span>
                <div className="p-2 rounded-xl bg-[#F0FDFA] text-[#0D9488]">
                  <Award className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-bold text-[#0D9488] tabular-nums">
                  {Number(volunteerData.totalVerifiedHours || 0).toFixed(1)}
                </span>
                <span className="text-[11px] font-semibold text-emerald-700">
                  ساعة موثقة
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#475569]">
                  مهامي النشطة
                </span>
                <div className="p-2 rounded-xl bg-[#F0FDFA] text-[#0D9488]">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
                  {volunteerData.assignedTasksCount || 0}
                </span>
                <span className="text-[11px] text-[#475569]">مهمة جارية</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#475569]">
                  نقاط الخبرة
                </span>
                <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
                  <Trophy className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-bold text-amber-600 tabular-nums">
                  {volunteerData.user?.xp ?? 0}
                </span>
                <span className="text-[11px] font-semibold text-amber-700">
                  نقطة كفاءة
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#475569]">
                  سلسلة الالتزام
                </span>
                <div className="p-2 rounded-xl bg-[#F0FDFA] text-[#0D9488]">
                  <Sparkles className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
                  {volunteerData.user?.currentStreak ?? 0}
                </span>
                <span className="text-[11px] text-[#475569]">مهام متتالية</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Active Tasks */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
              <div className="p-5 border-b border-[#E2E8F0] flex items-center justify-between bg-[#F8FAFC]">
                <h2 className="text-sm sm:text-base font-bold text-[#0F172A] flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#0D9488]" />
                  <span>مهامي قيد التنفيذ</span>
                </h2>
                <Link
                  href="/dashboard/tasks"
                  prefetch={false}
                  className="text-xs font-bold text-[#0D9488] hover:underline flex items-center gap-1"
                >
                  <span>مساحة المهام</span>
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Link>
              </div>

              {!volunteerData.activeTasks ||
              volunteerData.activeTasks.length === 0 ? (
                <div className="p-10 text-center space-y-3">
                  <p className="text-xs text-[#64748B]">
                    لا توجد مهام مسندة إليك حالياً. يمكنك تصفح المهام المفتوحة
                    لاستلام مهمة جديدة.
                  </p>
                  <Link
                    href="/dashboard/tasks"
                    prefetch={false}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-bold text-white hover:bg-[#0F766E]"
                  >
                    <span>استعراض المهام المفتوحة</span>
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-[#E2E8F0]">
                  {volunteerData.activeTasks.map((task: any) => (
                    <div
                      key={task.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FAFC] transition-colors"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${getTaskStatusStyle(
                              task.status
                            )}`}
                          >
                            {getTaskStatusLabel(task.status)}
                          </span>
                          {task.deadline && (
                            <span className="text-[11px] text-[#475569]">
                              الموعد: {formatArabicDate(task.deadline)}
                            </span>
                          )}
                        </div>
                        <h3 className="font-bold text-[#0F172A] text-sm truncate">
                          {task.title}
                        </h3>
                        <p className="text-xs text-[#475569]">
                          {task.parentInitiative?.team?.name || "الفريق"} •{" "}
                          <strong className="text-[#0F172A]">
                            {task.estimatedHours} ساعة تقديرية
                          </strong>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {task.status === "IN_PROGRESS" && (
                          <button
                            type="button"
                            onClick={() => setSelectedTaskForSubmit(task)}
                            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#0D9488] text-white text-xs font-bold hover:bg-[#0F766E] transition-colors flex items-center gap-1.5 cursor-pointer"
                          >
                            <Send className="h-3.5 w-3.5" />
                            <span>تسليم العمل</span>
                          </button>
                        )}
                        <Link
                          href={`/dashboard/tasks/${task.id}`}
                          prefetch={false}
                          className="min-h-[38px] inline-flex items-center px-3 py-1.5 rounded-xl bg-white border border-[#E2E8F0] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                        >
                          التفاصيل
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Public Portfolio Summary */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                <h2 className="text-sm sm:text-base font-bold text-[#0F172A] flex items-center gap-2">
                  <Award className="h-4 w-4 text-[#0D9488]" />
                  <span>الجواز التطوعي العام</span>
                </h2>
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  عام وموثق
                </span>
              </div>

              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-3">
                <div className="flex items-center gap-3">
                  {volunteerData.user?.avatarUrl ? (
                    <img
                      src={volunteerData.user.avatarUrl}
                      alt={volunteerData.user?.name || "المتطوع"}
                      className="h-10 w-10 rounded-full object-cover border border-[#E2E8F0] bg-white"
                    />
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-[#0D9488] text-white flex items-center justify-center font-bold text-sm">
                      {(volunteerData.user?.name || user.name || "م")
                        .trim()
                        .charAt(0)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#0F172A] truncate">
                      {volunteerData.user?.name || user.name || "ملفي التطوعي"}
                    </h3>
                    <p className="text-xs text-[#475569] truncate">
                      {volunteerData.user?.headline || "عضو متطوع نشط"}
                    </p>
                  </div>
                </div>

                <div className="border-t border-[#E2E8F0] pt-2.5 flex justify-between text-xs">
                  <span className="text-[#475569]">إجمالي الساعات المعتمدة:</span>
                  <span className="font-bold text-[#0D9488] tabular-nums">
                    {Number(volunteerData.totalVerifiedHours || 0).toFixed(1)} ساعة
                  </span>
                </div>

                {volunteerData.user?.portfolioSlug && (
                  <Link
                    href={`/p/${volunteerData.user.portfolioSlug}`}
                    prefetch={false}
                    target="_blank"
                    className="w-full min-h-[42px] py-2 px-3 rounded-xl bg-[#0F172A] text-white text-xs font-bold hover:bg-slate-800 transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Award className="h-3.5 w-3.5 text-[#0D9488]" />
                    <span>عرض الجواز والشهادة الموثقة</span>
                    <ExternalLink className="h-3 w-3 opacity-80" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      {selectedDispute && (
        <DisputeResolutionModal
          isOpen={!!selectedDispute}
          onClose={() => setSelectedDispute(null)}
          submission={{
            id: selectedDispute.id,
            submittedHours: selectedDispute.submittedHours,
            disputeReason: selectedDispute.disputeReason,
            volunteer: selectedDispute.volunteer,
            task: {
              title: selectedDispute.task?.title || "مهمة",
              estimatedHours: selectedDispute.task?.estimatedHours || 0,
            },
          }}
          reviewerId={user.id}
          onSuccess={() => {
            setSelectedDispute(null);
            router.refresh();
          }}
        />
      )}

      {selectedTaskForSubmit && (
        <SubmitWorkModal
          isOpen={!!selectedTaskForSubmit}
          onClose={() => setSelectedTaskForSubmit(null)}
          task={{
            id: selectedTaskForSubmit.id,
            title: selectedTaskForSubmit.title,
            estimatedHours: selectedTaskForSubmit.estimatedHours,
          }}
          volunteerId={user.id}
          onSuccess={() => {
            setSelectedTaskForSubmit(null);
            router.refresh();
          }}
        />
      )}

      <WeeklyReportModal
        isOpen={showWeeklyReport}
        onClose={() => setShowWeeklyReport(false)}
        currentRole={role}
        teamData={teamData}
        volunteerData={volunteerData}
        activeTeam={activeTeam ?? undefined}
      />

      {teamPassportData && (
        <TeamPassportModal
          isOpen={showTeamPassport}
          onClose={() => setShowTeamPassport(false)}
          team={teamPassportData}
        />
      )}
    </div>
  );
}
