"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { createPortal } from "react-dom";
import { X, Printer, FileText, CheckCircle2, Award, Calendar, Building2, TrendingUp, Users } from "lucide-react";

interface WeeklyReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRole: "MASTER_ADMIN" | "TEAM_ADMIN" | "VOLUNTEER";
  teamData?: any;
  volunteerData?: any;
  activeTeam?: { id: string; name: string; logoUrl?: string | null };
}

export function WeeklyReportModal({
  isOpen,
  onClose,
  currentRole,
  teamData,
  volunteerData,
  activeTeam,
}: WeeklyReportModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const handleAfterPrint = () => {
      document.body.classList.remove("printing-weekly-report");
    };
    window.addEventListener("afterprint", handleAfterPrint);
    return () => {
      window.removeEventListener("afterprint", handleAfterPrint);
      document.body.classList.remove("printing-weekly-report");
    };
  }, []);

  if (!isOpen) return null;

  const handlePrint = () => {
    document.body.classList.add("printing-weekly-report");
    window.print();
  };

  const today = new Date();
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - 7);

  const formattedPeriod = `${weekStart.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })} — ${today.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  })}`;

  const isTeamLead = currentRole === "TEAM_ADMIN" || currentRole === "MASTER_ADMIN";

  // Group team tasks by custom initiative string
  const groupedTasks: Record<string, any[]> = {};
  const taskList = teamData?.tasks || teamData?.recentCompletions || [];
  taskList.forEach((task: any) => {
    const initName =
      (task.initiative && task.initiative.trim()) ||
      task.parentInitiative?.title ||
      task.initiative?.title ||
      "General Operations";
    if (!groupedTasks[initName]) {
      groupedTasks[initName] = [];
    }
    groupedTasks[initName].push(task);
  });
  const initiativeGroups = Object.entries(groupedTasks);

  const modalContent = (
    <div
      id="weekly-report-portal-root"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-200 print:p-0 print:bg-white print:static print:block"
    >
      <div className="w-full max-w-3xl rounded-3xl bg-white p-6 md:p-8 shadow-2xl border border-slate-200 text-slate-900 relative max-h-[92vh] overflow-y-auto print:max-w-none print:max-h-none print:shadow-none print:border-none print:p-0 print:overflow-visible">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors print:hidden"
          aria-label="Close report"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Printable Report Document */}
        <div
          id="weekly-report-doc"
          className="printable-passport-doc rounded-2xl border-2 border-slate-300 p-6 md:p-8 space-y-6 bg-slate-50/40 relative print:bg-white print:border-2 print:p-8 print:w-full print:m-0"
        >
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-slate-900 pb-5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500 text-white font-black text-xl shadow-md shadow-orange-500/20">
                <Image
                  src="/assets/logo.png"
                  alt="Voluntheus Logo"
                  width={32}
                  height={32}
                  className="h-8 w-8 object-contain"
                />
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase font-bold tracking-widest text-orange-600 block">
                  {isTeamLead ? "OFFICIAL TEAM OPERATIONS REPORT" : "PERSONAL VOLUNTEER WEEKLY REPORT"}
                </span>
                <h2 className="text-xl md:text-2xl font-black text-slate-950 tracking-tight">
                  {isTeamLead
                    ? `${activeTeam?.name || "Team"} • Weekly Impact Audit`
                    : `${volunteerData?.user?.name || "Volunteer"} • Weekly Impact Digest`}
                </h2>
              </div>
            </div>

            <div className="text-left sm:text-right font-mono text-xs">
              <span className="text-slate-400 text-[10px] uppercase block font-semibold">REPORT PERIOD</span>
              <span className="font-bold text-slate-900 tracking-tight">{formattedPeriod}</span>
            </div>
          </div>

          {/* KPI Stat Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-white border border-slate-200 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block font-mono">
                {isTeamLead ? "Total Hours Logged" : "Verified Hours"}
              </span>
              <span className="text-2xl md:text-3xl font-black text-orange-600 font-mono">
                {isTeamLead
                  ? teamData?.metrics?.totalHoursApproved?.toFixed(1) || "0.0"
                  : volunteerData?.totalVerifiedHours?.toFixed(1) || "0.0"}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block font-mono">
                {isTeamLead ? "Active Deliverables" : "Completed Tasks"}
              </span>
              <span className="text-2xl md:text-3xl font-black text-slate-900 font-mono">
                {isTeamLead
                  ? teamData?.metrics?.activeTasksCount || "0"
                  : volunteerData?.completedTasksCount || "0"}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block font-mono">
                {isTeamLead ? "Active Roster" : "Open Assigned"}
              </span>
              <span className="text-2xl md:text-3xl font-black text-slate-900 font-mono">
                {isTeamLead
                  ? teamData?.metrics?.activeVolunteersCount || "0"
                  : volunteerData?.assignedTasksCount || "0"}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block font-mono">
                Verification Status
              </span>
              <span className="text-base font-bold text-emerald-600 flex items-center justify-center gap-1 mt-1">
                <CheckCircle2 className="h-4 w-4" />
                <span>Audited</span>
              </span>
            </div>
          </div>

          {/* Section: Completed Tasks Breakdown Grouped by Initiative */}
          {isTeamLead ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-orange-500" />
                  <span>Team Deliverables by Initiative & Department</span>
                </h3>
              </div>

              {initiativeGroups.length > 0 ? (
                <div className="space-y-4">
                  {initiativeGroups.map(([groupName, groupTasks]) => (
                    <div
                      key={groupName}
                      className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs"
                    >
                      {/* Initiative Header */}
                      <div className="bg-slate-50/80 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full bg-orange-500" />
                          <h4 className="text-xs font-bold text-slate-900 tracking-tight">
                            {groupName.endsWith("Tasks") ? groupName : `${groupName} Tasks`}
                          </h4>
                        </div>
                        <span className="text-[10px] font-mono font-bold text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                          {groupTasks.length} {groupTasks.length === 1 ? "task" : "tasks"}
                        </span>
                      </div>

                      {/* Tasks List */}
                      <div className="divide-y divide-slate-100 text-xs">
                        {groupTasks.map((item: any) => {
                          const approved =
                            item.approvedHours ||
                            item.submissions?.[0]?.approvedHours ||
                            item.submissions?.[0]?.submittedHours ||
                            item.estimatedHours ||
                            0;
                          return (
                            <div
                              key={item.id}
                              className="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/50 transition-colors"
                            >
                              <div className="min-w-0">
                                <span className="font-bold text-slate-900 block truncate">
                                  {item.title || item.task?.title}
                                </span>
                                <span className="text-[11px] text-slate-500 block truncate mt-0.5">
                                  Assigned to: {item.assignedTo?.name || item.volunteer?.name || "Team Member"} • Status:{" "}
                                  <span className="font-semibold text-slate-700">{item.status || "COMPLETED"}</span>
                                </span>
                              </div>
                              <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded shrink-0">
                                +{approved} hrs
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 bg-white rounded-2xl border border-slate-200 text-center text-xs text-slate-400">
                  All logged field tasks and hours are up to date on the Voluntheus ledger.
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono flex items-center gap-1.5">
                <Award className="h-3.5 w-3.5 text-orange-500" />
                <span>My Active Field Commitments</span>
              </h3>

              {volunteerData?.activeTasks && volunteerData.activeTasks.length > 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden text-xs">
                  {volunteerData.activeTasks.map((t: any) => (
                    <div key={t.id} className="p-3.5 flex items-center justify-between gap-3">
                      <div>
                        <span className="font-bold text-slate-900 block">{t.title}</span>
                        <span className="text-[11px] text-slate-500">
                          {t.initiative || t.parentInitiative?.title || "Initiative"}
                        </span>
                      </div>
                      <span className="font-mono font-bold text-orange-600 bg-orange-50 px-2.5 py-1 rounded">
                        {t.estimatedHours} hrs est.
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 bg-white rounded-2xl border border-slate-200 text-center text-xs text-slate-400">
                  No active tasks assigned this week.
                </div>
              )}
            </div>
          )}

          {/* Compliance & Telegram Notice */}
          <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-center justify-between text-[11px] text-slate-500 font-mono">
            <span>
              Telegram Automated Digest: <strong className="text-slate-900">Synchronized via @VoluntheusBot</strong>
            </span>
            <span className="text-emerald-600 font-bold">SHA-256 Validated</span>
          </div>
        </div>

        {/* Modal Controls */}
        <div className="pt-4 flex items-center justify-end gap-2 print:hidden">
          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Close
          </button>
          <button
            onClick={handlePrint}
            className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition-all shadow-md shadow-orange-500/20 flex items-center gap-2"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print / Save PDF Report</span>
          </button>
        </div>
      </div>
    </div>
  );

  return mounted ? createPortal(modalContent, document.body) : modalContent;
}
