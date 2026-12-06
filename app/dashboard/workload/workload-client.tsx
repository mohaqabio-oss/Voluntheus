"use client";

import React, { useState } from "react";
import {
  Users,
  Search,
  Clock,
  Sparkles,
  AlertTriangle,
} from "lucide-react";

interface TeamMemberWorkload {
  id: string;
  role: string;
  department: { id: string; name: string } | null;
  user: {
    id: string;
    name: string | null;
    email: string;
    avatarUrl: string | null;
    xp: number;
    totalVerifiedHours: number;
    busyUntil: string | null;
    busyReason: string | null;
    assignedTasks: {
      id: string;
      title: string;
      priority: string;
      deadline: string | null;
      estimatedHours: number;
    }[];
  };
}

export function WorkloadClient({
  initialMembers,
}: {
  initialMembers: TeamMemberWorkload[];
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState<string>("ALL");
  const [filterLevel, setFilterLevel] = useState<string>("ALL");

  const departments = Array.from(
    new Set(initialMembers.map((m) => m.department?.name).filter(Boolean))
  );

  const filteredMembers = initialMembers.filter((m) => {
    const name = m.user.name || "";
    const email = m.user.email || "";
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !query ||
      name.toLowerCase().includes(query) ||
      email.toLowerCase().includes(query);

    const matchesDept =
      selectedDepartment === "ALL" || m.department?.name === selectedDepartment;

    const taskCount = m.user.assignedTasks.length;
    let matchesLevel = true;
    if (filterLevel === "GREEN") matchesLevel = taskCount <= 1;
    if (filterLevel === "YELLOW") matchesLevel = taskCount >= 2 && taskCount <= 3;
    if (filterLevel === "RED") matchesLevel = taskCount >= 4;

    return matchesSearch && matchesDept && matchesLevel;
  });

  const greenCount = initialMembers.filter(
    (m) => m.user.assignedTasks.length <= 1
  ).length;
  const yellowCount = initialMembers.filter(
    (m) => m.user.assignedTasks.length >= 2 && m.user.assignedTasks.length <= 3
  ).length;
  const redCount = initialMembers.filter(
    (m) => m.user.assignedTasks.length >= 4
  ).length;

  return (
    <div className="space-y-6">
      {/* Metric Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setFilterLevel("ALL")}
          className={`p-4 rounded-xl border text-start transition-all cursor-pointer bg-white shadow-xs ${
            filterLevel === "ALL"
              ? "border-[#0D9488] ring-2 ring-[#0D9488]/15"
              : "border-[#E2E8F0] hover:border-[#CBD5E1]"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#475569]">
              إجمالي المتطوعين
            </span>
            <Users className="w-4 h-4 text-[#0D9488]" />
          </div>
          <span className="text-2xl font-bold text-[#0F172A] mt-1.5 block tabular-nums">
            {initialMembers.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setFilterLevel("GREEN")}
          className={`p-4 rounded-xl border text-start transition-all cursor-pointer bg-white shadow-xs ${
            filterLevel === "GREEN"
              ? "border-emerald-500 ring-2 ring-emerald-500/15"
              : "border-[#E2E8F0] hover:border-emerald-300"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-emerald-700">
              متاحون للتكليف (0-1)
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
          </div>
          <span className="text-2xl font-bold text-emerald-700 mt-1.5 block tabular-nums">
            {greenCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setFilterLevel("YELLOW")}
          className={`p-4 rounded-xl border text-start transition-all cursor-pointer bg-white shadow-xs ${
            filterLevel === "YELLOW"
              ? "border-amber-500 ring-2 ring-amber-500/15"
              : "border-[#E2E8F0] hover:border-amber-300"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-amber-700">
              عبء معتدل (2-3)
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
          </div>
          <span className="text-2xl font-bold text-amber-700 mt-1.5 block tabular-nums">
            {yellowCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setFilterLevel("RED")}
          className={`p-4 rounded-xl border text-start transition-all cursor-pointer bg-white shadow-xs ${
            filterLevel === "RED"
              ? "border-rose-500 ring-2 ring-rose-500/15"
              : "border-[#E2E8F0] hover:border-rose-300"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-rose-700">
              ضغط عمل مرتفع (4+)
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
          </div>
          <span className="text-2xl font-bold text-rose-700 mt-1.5 block tabular-nums">
            {redCount}
          </span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between p-3.5 rounded-xl bg-white border border-[#E2E8F0] shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search className="absolute start-3 top-2.5 h-4 w-4 text-[#475569]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث بالاسم أو البريد الإلكتروني..."
            className="w-full rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] ps-9 pe-3 py-2 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <label
            htmlFor="workload-dept-filter"
            className="text-xs font-medium text-[#475569] whitespace-nowrap"
          >
            القسم:
          </label>
          <select
            id="workload-dept-filter"
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            className="flex-1 sm:flex-none rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2 text-xs font-medium text-[#0F172A] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
          >
            <option value="ALL">جميع الأقسام</option>
            {departments.map((d) => (
              <option key={d as string} value={d as string}>
                {d as string}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Grid of Volunteers */}
      {filteredMembers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#CBD5E1] p-12 text-center bg-white">
          <p className="text-sm text-[#475569]">
            لا يوجد متطوعون يطابقون خيارات البحث الحالية.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMembers.map((member) => {
            const taskCount = member.user.assignedTasks.length;

            let cardAccentBorder = "border-emerald-200 hover:border-emerald-300";
            let statusBadge = "متاح للتكليف (طاقة استيعابية ممتازة)";
            let badgeBg =
              "bg-emerald-50 text-emerald-700 border-emerald-200";

            if (taskCount >= 4) {
              cardAccentBorder = "border-rose-200 hover:border-rose-300";
              statusBadge = "ضغط عمل مرتفع (تجنب تكليف مهام جديدة)";
              badgeBg = "bg-rose-50 text-rose-700 border-rose-200";
            } else if (taskCount >= 2) {
              cardAccentBorder = "border-amber-200 hover:border-amber-300";
              statusBadge = "عبء عمل متوسط (تكليف بحذر)";
              badgeBg = "bg-amber-50 text-amber-700 border-amber-200";
            }

            const isBusy =
              member.user.busyUntil &&
              new Date(member.user.busyUntil) > new Date();

            return (
              <div
                key={member.id}
                className={`rounded-2xl border bg-white p-5 shadow-xs transition-all duration-200 flex flex-col justify-between ${cardAccentBorder}`}
              >
                <div>
                  {/* Member Top Row */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] flex items-center justify-center font-bold text-[#0D9488] text-sm overflow-hidden shrink-0">
                        {member.user.avatarUrl ? (
                          <img
                            src={member.user.avatarUrl}
                            alt={member.user.name || "صورة المتطوع"}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          (member.user.name || member.user.email)
                            .charAt(0)
                            .toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-[#0F172A] truncate">
                          {member.user.name || "متطوع"}
                        </h3>
                        <p className="text-[11px] text-[#475569] truncate">
                          {member.user.email}
                        </p>
                      </div>
                    </div>

                    <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569] shrink-0">
                      {member.department?.name || "عام"}
                    </span>
                  </div>

                  {/* Busy / Out of Office Notice */}
                  {isBusy && (
                    <div className="mb-3 px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-[11px] text-rose-700 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        غير متاح حتى{" "}
                        {new Date(member.user.busyUntil!).toLocaleDateString(
                          "ar-EG"
                        )}{" "}
                        ({member.user.busyReason || "في إجازة"})
                      </span>
                    </div>
                  )}

                  {/* Status Indicator Pill */}
                  <div
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 mb-4 ${badgeBg}`}
                  >
                    <span className="truncate">{statusBadge}</span>
                    <span className="font-bold text-xs shrink-0 tabular-nums">
                      {taskCount} مهام نشطة
                    </span>
                  </div>

                  {/* Active Tasks Snippet */}
                  {taskCount > 0 ? (
                    <div className="space-y-1.5 mb-4">
                      <span className="text-[11px] font-semibold text-[#475569] block">
                        المهام قيد التنفيذ حالياً:
                      </span>
                      {member.user.assignedTasks.map((t) => (
                        <div
                          key={t.id}
                          className="px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs flex items-center justify-between gap-2 text-[#0F172A]"
                        >
                          <span className="truncate">{t.title}</span>
                          <span className="text-[11px] text-[#0D9488] font-semibold shrink-0 tabular-nums">
                            {t.estimatedHours} س
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-[#F8FAFC] border border-dashed border-[#CBD5E1] text-center text-xs text-[#475569] mb-4">
                      لا توجد مهام قيد التنفيذ حالياً. جاهز لاستلام تكليف جديد.
                    </div>
                  )}
                </div>

                {/* Bottom Stats */}
                <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#475569]">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#64748B]" />
                    <span>{member.user.totalVerifiedHours} ساعة موثقة</span>
                  </div>
                  <div className="flex items-center gap-1 text-[#0D9488] font-bold">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{member.user.xp || 0} نقطة خبرة</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
