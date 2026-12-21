import React from "react";
import type { Metadata } from "next";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, Landmark, ShieldCheck } from "lucide-react";
import { getOversightMonthlyReportData } from "@/lib/actions/oversight";
import { OfficialReportControls } from "@/components/oversight/official-report-controls";

export const maxDuration = 60;

export const metadata: Metadata = {
  title: "التقرير الشهري الرسمي | بوابة الجهات الرقابية",
  description:
    "تقرير رسمي موثّق للطباعة (A4 PDF) والتصدير (Excel CSV) حول ساعات العمل والمشاريع والمساهمين.",
};

interface ReportPageProps {
  searchParams: Promise<{
    entityId?: string;
    month?: string;
    year?: string;
    teamId?: string;
  }>;
}

export default async function OversightMonthlyReportPage({
  searchParams,
}: ReportPageProps) {
  const params = await searchParams;
  const parsedMonth = params.month ? Number(params.month) : undefined;
  const parsedYear = params.year ? Number(params.year) : undefined;

  const { data: report } = await getOversightMonthlyReportData({
    entityId: params.entityId,
    month: Number.isFinite(parsedMonth) ? parsedMonth : undefined,
    year: Number.isFinite(parsedYear) ? parsedYear : undefined,
    teamId: params.teamId,
  });

  const appOrigin =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "") ||
    "https://voluntheus.pmthiq.online";
  const verificationUrl = `${appOrigin}/oversight/report?entityId=${
    report.entity?.id || ""
  }&month=${report.month}&year=${report.year}${
    report.selectedTeamId !== "ALL" ? `&teamId=${report.selectedTeamId}` : ""
  }`;

  const issuedDateAr = new Date(report.generatedAtIso).toLocaleString(
    "ar-EG",
    {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }
  );

  return (
    <div dir="rtl" className="space-y-6 pb-10 print:pb-0 print:space-y-4">
      <OfficialReportControls report={report} />

      {/* A4 Print-Ready Official Arabic Document */}
      <article className="bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-10 shadow-xs space-y-6 print:border-2 print:border-[#0F172A] print:rounded-xl print:shadow-none print:p-6">
        {/* Official Letterhead */}
        <header className="border-b-2 border-[#0F172A] pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4">
            {report.entity?.logoUrl ? (
              <img
                src={report.entity.logoUrl}
                alt={report.entity.name}
                className="h-16 w-16 rounded-2xl object-contain border border-[#E2E8F0] bg-white p-1.5 shrink-0"
              />
            ) : (
              <div className="h-16 w-16 rounded-2xl bg-[#0D9488] text-white flex items-center justify-center shrink-0">
                <Landmark className="h-8 w-8" />
              </div>
            )}

            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-2.5 py-0.5 text-[11px] font-bold text-[#0D9488]">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>وثيقة رقابية موثقة — منصة فولنثيوس</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
                {report.entity?.name || "الجهة الرقابية الرسمية"}
              </h1>
              <p className="text-xs sm:text-sm font-semibold text-[#475569]">
                تقرير الأداء الموثّق الشهري • {report.monthLabelAr}
              </p>
              <p className="text-xs text-[#0F172A]">
                <span className="font-bold">النطاق: </span>
                {report.selectedTeam ? (
                  <span>
                    {report.selectedTeam.name} ({report.selectedTeam.teamTypeBadge}
                    )
                    {report.selectedTeam.governorate
                      ? ` • ${report.selectedTeam.governorate}`
                      : ""}
                    {report.selectedTeam.officialRegNumber
                      ? ` • رقم التسجيل: ${report.selectedTeam.officialRegNumber}`
                      : ""}
                  </span>
                ) : (
                  <span>
                    تقرير مجمّع لجميع الفرق المرتبطة (
                    {report.kpis.teamsIncludedCount} فريق)
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-center rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 print:bg-white">
            <div className="p-1 bg-white rounded-lg border border-[#E2E8F0] shrink-0">
              <QRCodeSVG
                value={verificationUrl}
                size={68}
                level="M"
                includeMargin={false}
              />
            </div>
            <div className="space-y-0.5 text-[10px] text-[#475569]">
              <span className="font-bold text-[#0F172A] block">
                رمز التحقق الرقمي
              </span>
              <span
                dir="ltr"
                className="font-mono font-bold text-[#0D9488] block"
              >
                {report.reportReferenceCode}
              </span>
              <span className="block">تاريخ الإصدار: {issuedDateAr}</span>
            </div>
          </div>
        </header>

        {/* KPI Summary Boxes */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-center print:bg-white">
            <span className="text-[10px] font-semibold text-[#475569] block">
              الفرق المشمولة
            </span>
            <span className="text-lg font-black text-[#0F172A] tabular-nums">
              {report.kpis.teamsIncludedCount}
            </span>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-center print:bg-white">
            <span className="text-[10px] font-semibold text-[#475569] block">
              الساعات الموثقة
            </span>
            <span className="text-lg font-black text-[#0D9488] tabular-nums">
              {report.kpis.totalVerifiedHours.toFixed(1)}
            </span>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-center print:bg-white">
            <span className="text-[10px] font-semibold text-[#475569] block">
              المهام المعتمدة
            </span>
            <span className="text-lg font-black text-[#0F172A] tabular-nums">
              {report.kpis.completedTasksCount}
            </span>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-center print:bg-white">
            <span className="text-[10px] font-semibold text-[#475569] block">
              المشاريع والفعاليات
            </span>
            <span className="text-lg font-black text-[#0F172A] tabular-nums">
              {report.kpis.completedProjectsAndEventsCount}
            </span>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-center print:bg-white">
            <span className="text-[10px] font-semibold text-[#475569] block">
              المساهمون النشطون
            </span>
            <span className="text-lg font-black text-[#0F172A] tabular-nums">
              {report.kpis.activeContributorsCount}
            </span>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-center print:bg-white">
            <span className="text-[10px] font-semibold text-[#475569] block">
              الالتزام بالموعد
            </span>
            <span className="text-lg font-black text-[#0D9488] tabular-nums">
              {report.kpis.onTimeRatePercent !== null
                ? `${report.kpis.onTimeRatePercent}%`
                : "—"}
            </span>
          </div>
        </section>

        {/* Aggregated Per-Team Breakdown */}
        {report.selectedTeamId === "ALL" && report.teamsBreakdown.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-sm font-bold text-[#0F172A] border-b border-[#E2E8F0] pb-2">
              ملخص أداء الفرق المرتبطة خلال {report.monthLabelAr}
            </h2>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[#E2E8F0] text-start text-xs">
                <thead className="bg-[#F8FAFC] text-[#475569] font-bold">
                  <tr>
                    <th className="px-3 py-2.5">الفريق</th>
                    <th className="px-3 py-2.5">التصنيف</th>
                    <th className="px-3 py-2.5">المحافظة</th>
                    <th className="px-3 py-2.5 text-center">المساهمون</th>
                    <th className="px-3 py-2.5 text-center">المشاريع</th>
                    <th className="px-3 py-2.5 text-center">المهام المعتمدة</th>
                    <th className="px-3 py-2.5 text-center">الساعات الموثقة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {report.teamsBreakdown.map((tb) => (
                    <tr key={tb.teamId}>
                      <td className="px-3 py-2 font-bold text-[#0F172A]">
                        {tb.teamName}
                      </td>
                      <td className="px-3 py-2 text-[#475569]">
                        {tb.teamTypeBadge}
                      </td>
                      <td className="px-3 py-2 text-[#475569]">
                        {tb.governorate || "—"}
                      </td>
                      <td className="px-3 py-2 text-center tabular-nums">
                        {tb.activeContributorsCount}
                      </td>
                      <td className="px-3 py-2 text-center tabular-nums">
                        {tb.projectsAndEventsCount}
                      </td>
                      <td className="px-3 py-2 text-center tabular-nums">
                        {tb.completedTasksCount}
                      </td>
                      <td className="px-3 py-2 text-center font-bold text-[#0D9488] tabular-nums">
                        {tb.verifiedHours.toFixed(1)} س
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Completed Projects, Workshops & Deliverables */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold text-[#0F172A] border-b border-[#E2E8F0] pb-2">
            المشاريع والورش والمخرجات المنجزة ({report.completedItems.length})
          </h2>
          {(report.completedItemsTotalCount ?? report.completedItems.length) >
            report.completedItems.length && (
            <p className="text-[11px] font-medium text-[#475569]">
              يتم عرض أحدث {report.completedItems.length} مخرجاً من أصل{" "}
              {report.completedItemsTotalCount} للحفاظ على سرعة التحميل والطباعة.
            </p>
          )}

          {report.completedItems.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center text-xs text-[#64748B]">
              لا توجد مشاريع أو مخرجات معتمدة مسجلة خلال هذه الفترة.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[#E2E8F0] text-start text-xs">
                <thead className="bg-[#F8FAFC] text-[#475569] font-bold">
                  <tr>
                    <th className="px-3 py-2.5">العنوان</th>
                    <th className="px-3 py-2.5">الفريق</th>
                    <th className="px-3 py-2.5">النوع</th>
                    <th className="px-3 py-2.5">التاريخ</th>
                    <th className="px-3 py-2.5 text-center">الساعات</th>
                    <th className="px-3 py-2.5 text-center">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {report.completedItems.map((item) => (
                    <tr key={item.id}>
                      <td className="px-3 py-2 font-bold text-[#0F172A]">
                        {item.title}
                      </td>
                      <td className="px-3 py-2 text-[#475569]">
                        {item.teamName}
                      </td>
                      <td className="px-3 py-2 text-[#475569]">
                        {item.kindLabel}
                      </td>
                      <td className="px-3 py-2 text-[#475569] tabular-nums">
                        {new Date(item.dateIso).toLocaleDateString("ar-EG")}
                      </td>
                      <td className="px-3 py-2 text-center font-bold tabular-nums text-[#0D9488]">
                        {item.hours !== null ? `${item.hours} س` : "—"}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span className="inline-block rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          {item.statusLabel}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Top Contributors */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold text-[#0F172A] border-b border-[#E2E8F0] pb-2">
            أبرز المساهمين خلال {report.monthLabelAr} ({report.topContributors.length})
          </h2>

          {report.topContributors.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center text-xs text-[#64748B]">
              لا توجد مساهمات مسجلة بالساعات المعتمدة خلال هذه الفترة.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[#E2E8F0] text-start text-xs">
                <thead className="bg-[#F8FAFC] text-[#475569] font-bold">
                  <tr>
                    <th className="px-3 py-2.5 text-center w-12">#</th>
                    <th className="px-3 py-2.5">الاسم واللقب</th>
                    <th className="px-3 py-2.5">الفريق</th>
                    <th className="px-3 py-2.5 text-center">المهام المنجزة</th>
                    <th className="px-3 py-2.5 text-center">النقاط</th>
                    <th className="px-3 py-2.5 text-center">الساعات الموثقة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {report.topContributors.map((c, idx) => (
                    <tr key={`${c.userId}-${c.teamName}-${idx}`}>
                      <td className="px-3 py-2 text-center font-bold tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="px-3 py-2">
                        <span className="font-bold text-[#0F172A]">
                          {c.name}
                        </span>
                        {c.customTitle && (
                          <span className="ms-2 inline-block rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-2 py-0.5 text-[10px] font-semibold text-[#0D9488]">
                            {c.customTitle}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-[#475569]">{c.teamName}</td>
                      <td className="px-3 py-2 text-center tabular-nums">
                        {c.completedTasksCount}
                      </td>
                      <td className="px-3 py-2 text-center tabular-nums text-[#0F172A] font-semibold">
                        {c.pointsEarned}
                      </td>
                      <td className="px-3 py-2 text-center font-bold text-[#0D9488] tabular-nums">
                        {c.verifiedHours.toFixed(1)} س
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Official Audit Footer */}
        <footer className="pt-4 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#475569]">
          <div className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A]">
            <CheckCircle2 className="h-4 w-4 text-[#0D9488]" />
            <span>
              تقرير آلي موثق مدعوم بسجل التدقيق الذري (
              {report.kpis.auditEntriesCount} عملية تدقيق مسجلة خلال الفترة).
            </span>
          </div>
          <span>صادر عن بوابة الرقابة الرسمية — منصة فولنثيوس 2.0</span>
        </footer>
      </article>
    </div>
  );
}
