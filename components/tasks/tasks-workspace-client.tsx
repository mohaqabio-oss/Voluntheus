"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  CheckSquare,
  Clock,
  Calendar as CalendarIcon,
  User,
  Layers,
  Sparkles,
  Activity,
  ChevronLeft,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CreateTaskModal,
  type DepartmentOption,
  type SmartMemberOption,
} from "@/components/tasks/create-task-modal";
import { TaskDetailDrawer } from "@/components/tasks/task-detail-drawer";
import {
  CalendarPanel,
  type CalendarTaskSummary,
} from "@/components/tasks/calendar-panel";
import { OpenTasksClient } from "@/app/dashboard/open-tasks/open-tasks-client";
import { WorkloadClient } from "@/app/dashboard/workload/workload-client";
import {
  formatArabicDate,
  getTaskPriorityLabel,
  getTaskPriorityStyle,
  getTaskStatusLabel,
  getTaskStatusStyle,
} from "@/lib/arabic-labels";
import type { RoleView } from "@/components/layout/nav-config";

export interface SerializedTaskRow {
  id: string;
  title: string;
  description: string;
  estimatedHours: number;
  priority: string;
  status: string;
  deadline: string | null;
  initiative: string | null;
  departmentId: string | null;
  department: { id: string; name: string } | null;
  parentInitiative: { id: string; title: string } | null;
  assignedTo: {
    id: string;
    name: string | null;
    email: string;
    avatarUrl: string | null;
  } | null;
  _count?: { comments: number };
}

interface TasksWorkspaceClientProps {
  role: RoleView;
  currentUserId: string;
  activeTeamId?: string;
  initialTasks: SerializedTaskRow[];
  initialOpenTasks: any[];
  initialCalendarTasks: CalendarTaskSummary[];
  initialMonthIso: string;
  initialWorkloadMembers: any[];
  initiatives: { id: string; title: string }[];
  departments: DepartmentOption[];
  smartMembers: SmartMemberOption[];
  initialCreateOpen?: boolean;
  initialTab?: string;
}

const STATUS_FILTER_OPTIONS = [
  { key: "ALL", label: "الكل" },
  { key: "OPEN", label: "مفتوحة" },
  { key: "ASSIGNED", label: "مُسنَدة" },
  { key: "IN_PROGRESS", label: "قيد التنفيذ" },
  { key: "IN_REVIEW", label: "قيد المراجعة" },
  { key: "COMPLETED", label: "مكتملة" },
  { key: "REJECTED", label: "معتذر عنها" },
];

export function TasksWorkspaceClient({
  role,
  currentUserId,
  activeTeamId,
  initialTasks,
  initialOpenTasks,
  initialCalendarTasks,
  initialMonthIso,
  initialWorkloadMembers,
  initiatives,
  departments,
  smartMembers,
  initialCreateOpen = false,
  initialTab = "team-tasks",
}: TasksWorkspaceClientProps) {
  const router = useRouter();
  const isAdmin = role === "TEAM_ADMIN" || role === "MASTER_ADMIN";

  const [activeTab, setActiveTab] = useState(initialTab);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(
    initialCreateOpen && isAdmin
  );
  const [drawerTaskId, setDrawerTaskId] = useState<string | null>(null);

  useEffect(() => {
    if (initialCreateOpen && isAdmin) {
      setIsCreateModalOpen(true);
    }
  }, [initialCreateOpen, isAdmin]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialTasks.filter((t) => {
      const matchesStatus =
        statusFilter === "ALL" || t.status === statusFilter;
      const matchesDept =
        departmentFilter === "ALL" || t.departmentId === departmentFilter;
      const matchesSearch =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        (t.assignedTo?.name || "").toLowerCase().includes(q) ||
        (t.parentInitiative?.title || "").toLowerCase().includes(q);
      return matchesStatus && matchesDept && matchesSearch;
    });
  }, [initialTasks, searchQuery, statusFilter, departmentFilter]);

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A]">
            المهام والتوزيع
          </h1>
          <p className="text-xs sm:text-sm text-[#475569]">
            {isAdmin
              ? "إدارة مهام الفريق، بورصة الاستلام الذاتي، التقويم الشهري، ومؤشر توزيع العبء."
              : "تابع مهامك المسندة، واستلم مهام جديدة من بورصة المهام المفتوحة."}
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#0F766E] transition-colors shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>إنشاء مهمة جديدة</span>
          </button>
        )}
      </div>

      {/* Unified Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <div className="overflow-x-auto pb-1">
          <TabsList className="w-max min-w-full sm:min-w-0">
            <TabsTrigger value="team-tasks">
              <CheckSquare className="h-4 w-4" />
              <span>{isAdmin ? "مهام الفريق" : "مهامي"}</span>
              <span className="rounded-full bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 text-[10px] font-bold text-[#475569] tabular-nums">
                {initialTasks.length}
              </span>
            </TabsTrigger>

            <TabsTrigger value="open-tasks">
              <Sparkles className="h-4 w-4" />
              <span>المهام المفتوحة</span>
              <span className="rounded-full bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 text-[10px] font-bold text-[#475569] tabular-nums">
                {initialOpenTasks.length}
              </span>
            </TabsTrigger>

            <TabsTrigger value="calendar">
              <CalendarIcon className="h-4 w-4" />
              <span>التقويم</span>
            </TabsTrigger>

            {isAdmin && (
              <TabsTrigger value="workload">
                <Activity className="h-4 w-4" />
                <span>توزيع العبء</span>
              </TabsTrigger>
            )}
          </TabsList>
        </div>

        {/* TAB 1: TEAM / MY TASKS */}
        <TabsContent value="team-tasks" className="space-y-4">
          {/* Search & Department Filter */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between p-3.5 rounded-2xl bg-white border border-[#E2E8F0] shadow-xs">
            <div className="relative w-full sm:w-80">
              <Search className="absolute start-3 top-2.5 h-4 w-4 text-[#475569]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث بعنوان المهمة أو المتطوع أو المبادرة..."
                className="w-full rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] ps-9 pe-3 py-2 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
              />
            </div>

            {departments.length > 0 && (
              <div className="flex items-center gap-2">
                <label
                  htmlFor="tasks-dept-filter"
                  className="text-xs font-medium text-[#475569] whitespace-nowrap"
                >
                  القسم:
                </label>
                <select
                  id="tasks-dept-filter"
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  className="flex-1 sm:flex-none rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2 text-xs font-medium text-[#0F172A] focus:outline-none focus:border-[#0D9488]"
                >
                  <option value="ALL">جميع الأقسام</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Status Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {STATUS_FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setStatusFilter(opt.key)}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  statusFilter === opt.key
                    ? "bg-[#0D9488] text-white shadow-xs"
                    : "bg-white border border-[#E2E8F0] text-[#475569] hover:border-[#0D9488]/50 hover:text-[#0F172A]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Empty State */}
          {filteredTasks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center space-y-2">
              <CheckSquare className="mx-auto h-10 w-10 text-[#94A3B8]" />
              <h3 className="text-sm font-bold text-[#0F172A]">
                لا توجد مهام مطابقة للبحث الحالي
              </h3>
              <p className="text-xs text-[#475569] max-w-md mx-auto">
                جرّب تغيير معايير التصفية أو أنشئ مهمة جديدة لتوزيعها على أعضاء
                الفريق.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Scannable Stacked Cards (< md) — Opens Full Page */}
              <div className="md:hidden space-y-3">
                {filteredTasks.map((task) => (
                  <Link
                    key={task.id}
                    href={`/dashboard/tasks/${task.id}`}
                    prefetch={false}
                    className="block rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs space-y-3 hover:border-[#0D9488] transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${getTaskStatusStyle(
                          task.status
                        )}`}
                      >
                        {getTaskStatusLabel(task.status)}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${getTaskPriorityStyle(
                          task.priority
                        )}`}
                      >
                        {getTaskPriorityLabel(task.priority)}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-[#0F172A] leading-snug">
                        {task.title}
                      </h3>
                      <p className="text-xs text-[#475569] mt-0.5 truncate">
                        {task.parentInitiative?.title ||
                          task.initiative ||
                          "مبادرة عامة"}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#E2E8F0] text-[11px] text-[#475569]">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                          <User className="h-3.5 w-3.5 text-[#0D9488]" />
                          <span>{task.assignedTo?.name || "غير مسندة"}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums font-semibold text-[#0F172A]">
                          <Clock className="h-3.5 w-3.5 text-[#64748B]" />
                          <span>{task.estimatedHours} س</span>
                        </span>
                      </div>
                      <ChevronLeft className="h-4 w-4 text-[#94A3B8]" />
                    </div>
                  </Link>
                ))}
              </div>

              {/* Desktop / Tablet Data Table (md+) — Opens Slide-Over Drawer */}
              <div className="hidden md:block rounded-2xl border border-[#E2E8F0] bg-white shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-[#E2E8F0] text-start text-xs">
                    <thead className="bg-[#F8FAFC] text-[#475569] font-bold">
                      <tr>
                        <th className="px-4 py-3">المهمة والمبادرة</th>
                        <th className="px-4 py-3">القسم</th>
                        <th className="px-4 py-3">المكلّف</th>
                        <th className="px-4 py-3 text-center">الأولوية</th>
                        <th className="px-4 py-3 text-center">الحالة</th>
                        <th className="px-4 py-3 text-center">الساعات / الموعد</th>
                        <th className="px-4 py-3 text-end">إجراء</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {filteredTasks.map((task) => (
                        <tr
                          key={task.id}
                          onClick={() => setDrawerTaskId(task.id)}
                          className="hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                        >
                          <td className="px-4 py-3.5 max-w-[280px]">
                            <p className="font-bold text-[#0F172A] truncate">
                              {task.title}
                            </p>
                            <p className="text-[11px] text-[#475569] truncate mt-0.5">
                              {task.parentInitiative?.title ||
                                task.initiative ||
                                "عام"}
                            </p>
                          </td>

                          <td className="px-4 py-3.5 whitespace-nowrap">
                            {task.department?.name ? (
                              <span className="inline-flex items-center gap-1 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 text-[11px] font-medium text-[#475569]">
                                <Layers className="h-3 w-3 text-[#0D9488]" />
                                {task.department.name}
                              </span>
                            ) : (
                              <span className="text-[#94A3B8]">—</span>
                            )}
                          </td>

                          <td className="px-4 py-3.5 whitespace-nowrap font-medium text-[#0F172A]">
                            {task.assignedTo?.name ||
                              task.assignedTo?.email || (
                                <span className="text-[#64748B]">غير مسندة</span>
                              )}
                          </td>

                          <td className="px-4 py-3.5 text-center whitespace-nowrap">
                            <span
                              className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${getTaskPriorityStyle(
                                task.priority
                              )}`}
                            >
                              {getTaskPriorityLabel(task.priority)}
                            </span>
                          </td>

                          <td className="px-4 py-3.5 text-center whitespace-nowrap">
                            <span
                              className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full ${getTaskStatusStyle(
                                task.status
                              )}`}
                            >
                              {getTaskStatusLabel(task.status)}
                            </span>
                          </td>

                          <td className="px-4 py-3.5 text-center whitespace-nowrap">
                            <span className="block font-bold text-[#0F172A] tabular-nums">
                              {task.estimatedHours} س
                            </span>
                            <span className="block text-[11px] text-[#475569]">
                              {formatArabicDate(task.deadline)}
                            </span>
                          </td>

                          <td
                            className="px-4 py-3.5 text-end whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => setDrawerTaskId(task.id)}
                              className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:border-[#0D9488] hover:text-[#0D9488] text-xs font-semibold text-[#0F172A] transition-colors cursor-pointer"
                            >
                              معاينة
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </TabsContent>

        {/* TAB 2: OPEN TASKS BOARD */}
        <TabsContent value="open-tasks">
          <OpenTasksClient initialTasks={initialOpenTasks} />
        </TabsContent>

        {/* TAB 3: CALENDAR */}
        <TabsContent value="calendar">
          <CalendarPanel
            initialMonthIso={initialMonthIso}
            initialTasks={initialCalendarTasks}
            teamId={activeTeamId}
            onSelectTask={(id) => setDrawerTaskId(id)}
          />
        </TabsContent>

        {/* TAB 4: WORKLOAD (ADMIN ONLY) */}
        {isAdmin && (
          <TabsContent value="workload">
            <WorkloadClient initialMembers={initialWorkloadMembers} />
          </TabsContent>
        )}
      </Tabs>

      {/* Responsive Task Detail Slide-Over Drawer (md+) */}
      <TaskDetailDrawer
        taskId={drawerTaskId}
        onClose={() => setDrawerTaskId(null)}
        currentUserId={currentUserId}
        isAdmin={isAdmin}
        onMutated={() => router.refresh()}
      />

      {/* Upgraded Smart CreateTaskModal */}
      {isAdmin && (
        <CreateTaskModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          initiatives={initiatives}
          departments={departments}
          members={smartMembers}
          currentUserId={currentUserId}
          onSuccess={() => router.refresh()}
        />
      )}
    </div>
  );
}
