"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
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
  Repeat,
} from "lucide-react";
import { getCalendarTasks } from "@/lib/actions/tasks";
import {
  WEEKDAY_LABELS_AR,
  getTaskStatusLabel,
  getTaskStatusStyle,
} from "@/lib/arabic-labels";
import { cn } from "@/lib/utils";

export interface CalendarTaskSummary {
  id: string;
  originalTaskId?: string;
  title: string;
  estimatedHours: number;
  priority: string;
  status: string;
  isWeeklyRoutine?: boolean;
  calendarDate: string;
  assignedTo?: {
    id: string;
    name: string | null;
    email: string;
  } | null;
}

interface CalendarPanelProps {
  initialMonthIso: string;
  initialTasks: CalendarTaskSummary[];
  teamId?: string;
  onSelectTask?: (taskId: string) => void;
}

export function CalendarPanel({
  initialMonthIso,
  initialTasks,
  teamId,
  onSelectTask,
}: CalendarPanelProps) {
  const [currentMonth, setCurrentMonth] = useState<Date>(
    () => new Date(initialMonthIso)
  );
  const [tasks, setTasks] = useState<CalendarTaskSummary[]>(initialTasks);
  const [loading, setLoading] = useState(false);

  const navigateMonth = async (nextMonth: Date) => {
    setCurrentMonth(nextMonth);
    setLoading(true);
    const res = await getCalendarTasks({
      monthDate: nextMonth.toISOString(),
      teamId,
    });
    if (res.success && res.data) {
      setTasks(res.data as CalendarTaskSummary[]);
    }
    setLoading(false);
  };

  const calendarDays = useMemo(() => {
    const mStart = startOfMonth(currentMonth);
    const mEnd = endOfMonth(currentMonth);
    return eachDayOfInterval({
      start: startOfWeek(mStart, { weekStartsOn: 0 }),
      end: endOfWeek(mEnd, { weekStartsOn: 0 }),
    });
  }, [currentMonth]);

  const monthLabel = currentMonth.toLocaleDateString("ar-EG", {
    month: "long",
    year: "numeric",
  });

  const sortedAgendaTasks = useMemo(() => {
    return [...tasks].sort((a, b) =>
      a.calendarDate.localeCompare(b.calendarDate)
    );
  }, [tasks]);

  return (
    <div className="space-y-4" dir="rtl">
      {/* Month Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F0FDFA] text-[#0D9488] border border-[#CCFBF1]">
            <CalendarIcon className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#0F172A]">
              {monthLabel}
            </h2>
            <p className="text-[11px] text-[#475569]">
              {tasks.length} مهمة مجدولة خلال هذا الشهر
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={loading}
            onClick={() => navigateMonth(subMonths(currentMonth, 1))}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-[#0D9488] hover:text-[#0D9488] transition-colors cursor-pointer"
            aria-label="الشهر السابق"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => navigateMonth(new Date())}
            className="min-h-[40px] px-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#0F172A] hover:border-[#0D9488] hover:text-[#0D9488] transition-colors cursor-pointer"
          >
            اليوم
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => navigateMonth(addMonths(currentMonth, 1))}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-[#0D9488] hover:text-[#0D9488] transition-colors cursor-pointer"
            aria-label="الشهر التالي"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Mobile Agenda View (< md) */}
      <div className="md:hidden space-y-2.5">
        {sortedAgendaTasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center text-xs text-[#64748B]">
            لا توجد مهام مجدولة خلال شهر {monthLabel}.
          </div>
        ) : (
          sortedAgendaTasks.map((item) => {
            const targetId = item.originalTaskId || item.id;
            return (
              <Link
                key={item.id}
                href={`/dashboard/tasks/${targetId}`}
                prefetch={false}
                className="block rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs space-y-2 hover:border-[#0D9488]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#0D9488]">
                    {parseISO(item.calendarDate).toLocaleDateString("ar-EG", {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${getTaskStatusStyle(
                      item.status
                    )}`}
                  >
                    {getTaskStatusLabel(item.status)}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-[#0F172A] flex items-center gap-1.5">
                  {item.isWeeklyRoutine && (
                    <Repeat className="h-3.5 w-3.5 text-[#0D9488] shrink-0" />
                  )}
                  <span className="truncate">{item.title}</span>
                </h3>
                <div className="flex items-center justify-between text-[11px] text-[#475569]">
                  <span>{item.assignedTo?.name || "غير مسندة"}</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock className="h-3 w-3" />
                    {item.estimatedHours} س
                  </span>
                </div>
              </Link>
            );
          })
        )}
      </div>

      {/* Desktop / Tablet Monthly Grid (md+) */}
      <div className="hidden md:block rounded-2xl border border-[#E2E8F0] bg-white shadow-xs overflow-hidden">
        <div className="grid grid-cols-7 border-b border-[#E2E8F0] bg-[#F8FAFC]">
          {WEEKDAY_LABELS_AR.map((day) => (
            <div
              key={day}
              className="py-2.5 text-center text-xs font-bold text-[#475569]"
            >
              {day}
            </div>
          ))}
        </div>

        <div
          className={cn(
            "grid grid-cols-7 divide-x divide-x-reverse divide-y divide-[#E2E8F0]",
            loading && "opacity-60 pointer-events-none"
          )}
        >
          {calendarDays.map((day) => {
            const inMonth = isSameMonth(day, currentMonth);
            const today = isToday(day);
            const dayItems = tasks.filter((t) =>
              isSameDay(parseISO(t.calendarDate), day)
            );

            return (
              <div
                key={day.toISOString()}
                className={cn(
                  "min-h-[112px] p-2 space-y-1.5 transition-colors",
                  inMonth ? "bg-white" : "bg-[#F8FAFC]/70 text-[#94A3B8]"
                )}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold tabular-nums",
                      today
                        ? "bg-[#0D9488] text-white"
                        : inMonth
                        ? "text-[#0F172A]"
                        : "text-[#94A3B8]"
                    )}
                  >
                    {day.getDate()}
                  </span>
                  {dayItems.length > 0 && (
                    <span className="text-[10px] font-semibold text-[#64748B] tabular-nums">
                      {dayItems.length}
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  {dayItems.slice(0, 3).map((item) => {
                    const targetId = item.originalTaskId || item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectTask && onSelectTask(targetId)}
                        className="w-full text-start px-2 py-1 rounded-lg bg-[#F0FDFA] border border-[#CCFBF1] hover:border-[#0D9488] text-[11px] font-semibold text-[#0F766E] truncate flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        {item.isWeeklyRoutine && (
                          <Repeat className="h-3 w-3 shrink-0" />
                        )}
                        <span className="truncate">{item.title}</span>
                      </button>
                    );
                  })}
                  {dayItems.length > 3 && (
                    <span className="block text-[10px] font-semibold text-[#475569] px-1">
                      +{dayItems.length - 3} مهام إضافية
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
