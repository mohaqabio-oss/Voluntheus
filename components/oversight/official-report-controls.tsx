"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Download, Printer } from "lucide-react";
import type { OversightReportPayload } from "@/lib/actions/oversight";

const ARABIC_MONTHS = [
  { value: 1, label: "يناير (1)" },
  { value: 2, label: "فبراير (2)" },
  { value: 3, label: "مارس (3)" },
  { value: 4, label: "أبريل (4)" },
  { value: 5, label: "مايو (5)" },
  { value: 6, label: "يونيو (6)" },
  { value: 7, label: "يوليو (7)" },
  { value: 8, label: "أغسطس (8)" },
  { value: 9, label: "سبتمبر (9)" },
  { value: 10, label: "أكتوبر (10)" },
  { value: 11, label: "نوفمبر (11)" },
  { value: 12, label: "ديسمبر (12)" },
];

function sanitizeCsvCell(val: unknown): string {
  const raw = val === null || val === undefined ? "" : String(val);
  // Prevent CSV formula injection in Excel
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function OfficialReportControls({
  report,
}: {
  report: OversightReportPayload;
}) {
  const router = useRouter();

  const currentYear = new Date().getUTCFullYear();
  const years = [currentYear - 1, currentYear, currentYear + 1];

  const navigateWith = (next: {
    entityId?: string;
    month?: number;
    year?: number;
    teamId?: string;
  }) => {
    const query = new URLSearchParams();
    const entityId = next.entityId ?? report.entity?.id ?? "";
    const month = next.month ?? report.month;
    const year = next.year ?? report.year;
    const teamId = next.teamId ?? report.selectedTeamId;

    if (entityId) query.set("entityId", entityId);
    query.set("month", String(month));
    query.set("year", String(year));
    if (teamId && teamId !== "ALL") query.set("teamId", teamId);

    router.push(`/oversight/report?${query.toString()}`);
  };

  const handleExportCsv = () => {
    const rows: unknown[][] = [];

    rows.push(["تقرير الأداء الشهري الرسمي — منصة فولنثيوس"]);
    rows.push(["الجهة الرقابية", report.entity?.name || "—"]);
    rows.push([
      "النطاق",
      report.selectedTeam
        ? report.selectedTeam.name
        : "تقرير مجمّع لجميع الفرق المرتبطة",
    ]);
    rows.push(["الفترة", report.monthLabelAr]);
    rows.push(["الرمز المرجعي للتحقق", report.reportReferenceCode]);
    rows.push([]);

    rows.push(["ملخص المؤشرات الرئيسية", "القيمة"]);
    rows.push(["عدد الفرق المشمولة", report.kpis.teamsIncludedCount]);
    rows.push(["إجمالي الساعات الموثقة", report.kpis.totalVerifiedHours]);
    rows.push(["المهام المعتمدة", report.kpis.completedTasksCount]);
    rows.push([
      "المشاريع والفعاليات المنجزة",
      report.kpis.completedProjectsAndEventsCount,
    ]);
    rows.push(["المساهمون النشطون", report.kpis.activeContributorsCount]);
    rows.push([
      "نسبة الالتزام بالمواعيد",
      report.kpis.onTimeRatePercent !== null
        ? `${report.kpis.onTimeRatePercent}%`
        : "غير متاح",
    ]);
    rows.push(["سجلات التدقيق الموثقة", report.kpis.auditEntriesCount]);
    rows.push([]);

    if (report.teamsBreakdown.length > 0) {
      rows.push([
        "ملخص الفرق",
        "التصنيف",
        "المحافظة",
        "الساعات الموثقة",
        "المهام المعتمدة",
        "المشاريع والفعاليات",
        "المساهمون النشطون",
      ]);
      for (const tb of report.teamsBreakdown) {
        rows.push([
          tb.teamName,
          tb.teamTypeBadge,
          tb.governorate || "—",
          tb.verifiedHours,
          tb.completedTasksCount,
          tb.projectsAndEventsCount,
          tb.activeContributorsCount,
        ]);
      }
      rows.push([]);
    }

    if (report.completedItems.length > 0) {
      rows.push([
        "عنوان المشروع / المخرج",
        "الفريق",
        "التصنيف",
        "التاريخ",
        "الساعات",
        "الحالة",
      ]);
      for (const item of report.completedItems) {
        rows.push([
          item.title,
          item.teamName,
          item.kindLabel,
          new Date(item.dateIso).toLocaleDateString("ar-EG"),
          item.hours !== null ? item.hours : "—",
          item.statusLabel,
        ]);
      }
      rows.push([]);
    }

    if (report.topContributors.length > 0) {
      rows.push([
        "اسم المساهم",
        "اللقب التخصصي",
        "الفريق",
        "الساعات الموثقة",
        "المهام المكتملة",
        "النقاط المكتسبة",
      ]);
      for (const c of report.topContributors) {
        rows.push([
          c.name,
          c.customTitle || "—",
          c.teamName,
          c.verifiedHours,
          c.completedTasksCount,
          c.pointsEarned,
        ]);
      }
    }

    const csvString = rows
      .map((row) => row.map(sanitizeCsvCell).join(","))
      .join("\r\n");
    const csvWithBom = `\uFEFF${csvString}`;

    const blob = new Blob([csvWithBom], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `voluntheus-official-report-${report.year}-${String(
      report.month
    ).padStart(2, "0")}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      data-print-hide="true"
      dir="rtl"
      className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-xs space-y-4 print:hidden"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {report.entities.length > 1 && (
          <div>
            <label className="block text-[11px] font-bold text-[#475569] mb-1">
              الجهة الرقابية
            </label>
            <select
              value={report.entity?.id || ""}
              onChange={(e) =>
                navigateWith({ entityId: e.target.value, teamId: "ALL" })
              }
              className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#0F172A]"
            >
              {report.entities.map((ent) => (
                <option key={ent.id} value={ent.id}>
                  {ent.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-[11px] font-bold text-[#475569] mb-1">
            الشهر
          </label>
          <select
            value={report.month}
            onChange={(e) => navigateWith({ month: Number(e.target.value) })}
            className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#0F172A]"
          >
            {ARABIC_MONTHS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-[#475569] mb-1">
            السنة
          </label>
          <select
            value={report.year}
            onChange={(e) => navigateWith({ year: Number(e.target.value) })}
            className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#0F172A]"
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <div className={report.entities.length > 1 ? "" : "sm:col-span-2"}>
          <label className="block text-[11px] font-bold text-[#475569] mb-1">
            نطاق التقرير (فريق محدد أو مجمّع)
          </label>
          <select
            value={report.selectedTeamId}
            onChange={(e) => navigateWith({ teamId: e.target.value })}
            className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#0F172A]"
          >
            <option value="ALL">تقرير مجمّع لجميع الفرق المرتبطة</option>
            {report.affiliatedTeams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2 border-t border-[#E2E8F0]">
        <button
          type="button"
          onClick={handleExportCsv}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#0D9488] hover:text-[#0D9488] px-5 py-2 text-xs font-bold text-[#0F172A] transition-colors cursor-pointer"
        >
          <Download className="h-4 w-4 text-[#0D9488]" />
          <span>تصدير بيانات Excel (CSV)</span>
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] px-5 py-2 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer"
        >
          <Printer className="h-4 w-4" />
          <span>طباعة / حفظ كـ PDF رسمي</span>
        </button>
      </div>
    </section>
  );
}
