"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  format,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isToday,
  parseISO,
} from "date-fns";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
  CheckCircle2,
  Repeat,
  Plus,
  AlertCircle,
  X,
  ExternalLink,
  Layers,
  User,
  ListFilter,
  Grid,
} from "lucide-react";
import { getCalendarTasks } from "@/lib/actions/tasks";
import { getInitiatives } from "@/lib/actions/initiatives";
import { getTeamMembers } from "@/lib/actions/teams";
import { CreateTaskModal } from "@/components/tasks/create-task-modal";

interface CalendarTaskItem {
  id: string;
  originalTaskId?: string;
  title: string;
  description?: string;
  estimatedHours: number;
  priority: string;
  status: string;
  isWeeklyRoutine?: boolean;
  dayOfWeek?: number | null;
  isProjectedRoutine?: boolean;
  calendarDate: string;
  parentInitiative?: {
    id: string;
    title: string;
    team?: { id: string; name: string; slug: string };
  };
  assignedTo?: {
    id: string;
    name: string | null;
    email: string;
    avatarUrl?: string | null;
  } | null;
}

const WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function CalendarPage() {
  const { data: session } = useSession();
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
  const [tasks, setTasks] = useState<CalendarTaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Day Details Sheet / Dialog
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [selectedDayTasks, setSelectedDayTasks] = useState<CalendarTaskItem[]>([]);

  // Mobile View Switcher (grid vs agenda)
  const [viewMode, setViewMode] = useState<"grid" | "agenda">("grid");

  // Create Task Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [initiatives, setInitiatives] = useState<{ id: string; title: string }[]>([]);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);

  const userRole = (session?.user as any)?.activeTeamRole || session?.user?.globalRole;
  const isVolunteer = userRole === "VOLUNTEER" && session?.user?.globalRole !== "MASTER_ADMIN";
  const canCreate = !isVolunteer;

  const loadTasks = useCallback(async (targetDate: Date) => {
    setLoading(true);
    setError(null);
    try {
      const res = await getCalendarTasks({
        monthDate: targetDate,
      });

      if (res.success && res.data) {
        setTasks(res.data as CalendarTaskItem[]);
      } else {
        setError(res.error || "Failed to load calendar tasks.");
      }
    } catch (err: any) {
      console.error("[Calendar load error]", err);
      setError("An unexpected error occurred while loading the calendar.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks(currentMonth);
  }, [currentMonth, loadTasks]);

  // Load initiatives & members if user can create tasks
  useEffect(() => {
    async function loadMeta() {
      if (canCreate) {
        const [initRes, memRes] = await Promise.all([
          getInitiatives(session?.user?.activeTeamId || undefined),
          session?.user?.activeTeamId
            ? getTeamMembers(session.user.activeTeamId)
            : Promise.resolve({ success: false, data: [] }),
        ]);
        if (initRes.success && initRes.data) {
          setInitiatives(initRes.data);
        }
        if (memRes.success && memRes.data) {
          setTeamMembers(memRes.data);
        }
      }
    }
    if (session?.user) {
      loadMeta();
    }
  }, [session, canCreate]);

  // Month grid generation
  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const startDate = startOfWeek(monthStart, { weekStartsOn: 0 });
    const endDate = endOfWeek(monthEnd, { weekStartsOn: 0 });
    return eachDayOfInterval({ start: startDate, end: endDate });
  }, [currentMonth]);

  // Group tasks by calendar date string ("yyyy-MM-dd")
  const tasksByDate = useMemo(() => {
    const map = new Map<string, CalendarTaskItem[]>();
    for (const task of tasks) {
      if (!task.calendarDate) continue;
      const current = map.get(task.calendarDate) || [];
      current.push(task);
      map.set(task.calendarDate, current);
    }
    return map;
  }, [tasks]);

  // Handlers for month navigation
  const handlePrevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));
  const handleNextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const handleToday = () => setCurrentMonth(new Date());

  const handleDayClick = (day: Date) => {
    const dateStr = format(day, "yyyy-MM-dd");
    const dayTasks = tasksByDate.get(dateStr) || [];
    setSelectedDay(day);
    setSelectedDayTasks(dayTasks);
  };

  const closeDaySheet = () => {
    setSelectedDay(null);
    setSelectedDayTasks([]);
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-brand-dark dark:text-white">
              Task Calendar
            </h1>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-brand-orange/10 text-brand-orange border border-brand-orange/20">
              {isVolunteer ? "Personal Cockpit" : "Team Schedule"}
            </span>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {isVolunteer
              ? "All your assigned volunteer deliverables and active weekly routine commitments."
              : "Enterprise calendar view of team workflows, routines, and deliverable deadlines."}
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center flex-wrap gap-2.5">
          {/* View Toggle on Mobile */}
          <div className="flex md:hidden items-center rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
            <button
              onClick={() => setViewMode("grid")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === "grid"
                  ? "bg-white dark:bg-slate-900 text-brand-dark dark:text-white shadow-2xs"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              <Grid className="h-3.5 w-3.5 inline mr-1" /> Grid
            </button>
            <button
              onClick={() => setViewMode("agenda")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === "agenda"
                  ? "bg-white dark:bg-slate-900 text-brand-dark dark:text-white shadow-2xs"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              <ListFilter className="h-3.5 w-3.5 inline mr-1" /> Agenda
            </button>
          </div>

          {/* Month Navigation */}
          <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 shadow-2xs">
            <button
              onClick={handlePrevMonth}
              aria-label="Previous Month"
              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={handleToday}
              className="px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-brand-orange transition-colors"
            >
              Today
            </button>
            <button
              onClick={handleNextMonth}
              aria-label="Next Month"
              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Create Task Button (Admins) */}
          {canCreate && (
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-orange px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-brand-orange-hover transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>Create Task</span>
            </button>
          )}
        </div>
      </div>

      {/* Month Subtitle & Legend */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
        <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          {format(currentMonth, "MMMM yyyy")}
        </h2>

        {/* Legend */}
        <div className="flex items-center flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-400 font-medium">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-brand-orange inline-block"></span>
            <span>Pending / In Progress</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 inline-block"></span>
            <span>Completed</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-purple-500 inline-block"></span>
            <span>Weekly Routine</span>
          </span>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* VIEW 1: FULL MONTH GRID */}
      {viewMode === "grid" && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
          {/* Weekday Header */}
          <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/40 text-center py-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {WEEKDAY_NAMES.map((name) => (
              <div key={name}>{name}</div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-slate-800/80">
            {calendarDays.map((day) => {
              const dateStr = format(day, "yyyy-MM-dd");
              const isCurMonth = isSameMonth(day, currentMonth);
              const isCurDay = isToday(day);
              const dayTasks = tasksByDate.get(dateStr) || [];
              const maxDisplay = 3;
              const hasMore = dayTasks.length > maxDisplay;

              return (
                <div
                  key={dateStr}
                  onClick={() => handleDayClick(day)}
                  className={`min-h-[105px] sm:min-h-[125px] p-2 flex flex-col justify-between cursor-pointer transition-all hover:bg-orange-50/30 dark:hover:bg-slate-800/50 ${
                    !isCurMonth
                      ? "bg-slate-50/40 dark:bg-slate-950/20 text-slate-400 dark:text-slate-600"
                      : "bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                  }`}
                >
                  {/* Day Number Row */}
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex items-center justify-center text-xs font-semibold h-6 w-6 rounded-full transition-all ${
                        isCurDay
                          ? "bg-brand-orange text-white font-bold shadow-xs"
                          : !isCurMonth
                          ? "text-slate-400 dark:text-slate-600"
                          : "text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {format(day, "d")}
                    </span>

                    {dayTasks.length > 0 && (
                      <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 font-medium">
                        {dayTasks.length} {dayTasks.length === 1 ? "task" : "tasks"}
                      </span>
                    )}
                  </div>

                  {/* Task Pills */}
                  <div className="space-y-1 my-1.5 flex-1">
                    {dayTasks.slice(0, maxDisplay).map((t) => {
                      const isCompleted = t.status === "COMPLETED";
                      const isRoutine = t.isProjectedRoutine || t.isWeeklyRoutine;

                      const pillClass = isCompleted
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800"
                        : isRoutine
                        ? "bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800"
                        : "bg-orange-50 text-orange-900 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800";

                      return (
                        <div
                          key={t.id}
                          className={`truncate text-[11px] font-medium px-2 py-0.5 rounded border transition-all hover:scale-[1.02] flex items-center gap-1 ${pillClass}`}
                          title={`${t.title} (${t.estimatedHours} hrs)`}
                        >
                          {isRoutine && <Repeat className="h-2.5 w-2.5 shrink-0" />}
                          {isCompleted && <CheckCircle2 className="h-2.5 w-2.5 shrink-0 text-emerald-600" />}
                          <span className="truncate">{t.title}</span>
                        </div>
                      );
                    })}

                    {hasMore && (
                      <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 pl-1">
                        +{dayTasks.length - maxDisplay} more...
                      </div>
                    )}
                  </div>

                  {/* Subtle bottom indicator on mobile */}
                  <div className="h-1"></div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 2: AGENDA / LIST VIEW (Mobile & Quick Scan) */}
      {viewMode === "agenda" && (
        <div className="space-y-4">
          {calendarDays
            .filter((day) => isSameMonth(day, currentMonth))
            .filter((day) => {
              const dateStr = format(day, "yyyy-MM-dd");
              return (tasksByDate.get(dateStr) || []).length > 0;
            })
            .map((day) => {
              const dateStr = format(day, "yyyy-MM-dd");
              const dayTasks = tasksByDate.get(dateStr) || [];

              return (
                <div
                  key={dateStr}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                    <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                      {format(day, "EEEE, MMMM d")}
                    </span>
                    <span className="text-xs font-mono font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                      {dayTasks.length} {dayTasks.length === 1 ? "task" : "tasks"}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {dayTasks.map((t) => (
                      <div
                        key={t.id}
                        onClick={() => handleDayClick(day)}
                        className="p-3 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-950/40 flex items-center justify-between gap-3 cursor-pointer hover:border-brand-orange/40 transition-colors"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            {(t.isProjectedRoutine || t.isWeeklyRoutine) && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300">
                                Routine
                              </span>
                            )}
                            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {t.title}
                            </h4>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t.parentInitiative?.team?.name || "Team"} • {t.estimatedHours} hrs
                          </p>
                        </div>

                        <span
                          className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                            t.status === "COMPLETED"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                          }`}
                        >
                          {t.status.replace("_", " ")}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {/* SLIDE-OUT SHEET / MODAL FOR SELECTED DAY */}
      {selectedDay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-5 animate-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-brand-orange block">
                  Deliverable Schedule
                </span>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  {format(selectedDay, "EEEE, MMMM d, yyyy")}
                </h3>
              </div>
              <button
                onClick={closeDaySheet}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Task Items List */}
            <div className="space-y-3 overflow-y-auto flex-1 pr-1">
              {selectedDayTasks.length === 0 ? (
                <div className="text-center py-10 text-slate-400 dark:text-slate-500 text-xs">
                  No scheduled deliverables or routines for this date.
                </div>
              ) : (
                selectedDayTasks.map((t) => (
                  <div
                    key={t.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 space-y-3 hover:border-brand-orange/30 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          {(t.isProjectedRoutine || t.isWeeklyRoutine) && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 flex items-center gap-1">
                              <Repeat className="h-3 w-3" /> Routine
                            </span>
                          )}
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              t.status === "COMPLETED"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                            }`}
                          >
                            {t.status.replace("_", " ")}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {t.title}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {t.parentInitiative?.team?.name || "Team"} • {t.parentInitiative?.title || "General"}
                        </p>
                      </div>

                      <span className="text-xs font-mono font-bold text-brand-orange bg-brand-orange/10 px-2 py-0.5 rounded">
                        {t.estimatedHours} hrs
                      </span>
                    </div>

                    {t.description && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                        {t.description}
                      </p>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-slate-800/80 text-xs">
                      <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                        <User className="h-3.5 w-3.5" />
                        <span>{t.assignedTo?.name || t.assignedTo?.email || "Unassigned"}</span>
                      </div>

                      <Link
                        href={`/dashboard/tasks/${t.originalTaskId || t.id.replace(/-projected-.*$/, "")}`}
                        className="inline-flex items-center gap-1 font-semibold text-brand-orange hover:text-brand-orange-hover"
                      >
                        <span>View Task</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Modal Footer */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                onClick={closeDaySheet}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Task Creation Modal */}
      {canCreate && isCreateModalOpen && (
        <CreateTaskModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          initiatives={initiatives}
          members={teamMembers}
          currentUserId={session?.user?.id}
          onSuccess={() => {
            setIsCreateModalOpen(false);
            loadTasks(currentMonth);
          }}
        />
      )}
    </div>
  );
}
