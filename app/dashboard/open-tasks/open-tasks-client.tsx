"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Clock,
  Sparkles,
  CheckCircle2,
  Calendar,
  Flame,
  Search,
} from "lucide-react";
import { claimOpenTask } from "@/lib/actions/tasks";
import { TaskPriority } from "@prisma/client";

interface OpenTask {
  id: string;
  title: string;
  description: string;
  estimatedHours: number;
  priority: TaskPriority;
  deadline: string | null;
  createdAt: string;
  parentInitiative: {
    id: string;
    title: string;
    team: {
      id: string;
      name: string;
      slug: string;
      logoUrl: string | null;
    };
  };
}

export function OpenTasksClient({ initialTasks }: { initialTasks: OpenTask[] }) {
  const router = useRouter();
  const [tasks, setTasks] = useState<OpenTask[]>(initialTasks);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [successId, setSuccessId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPriority, setSelectedPriority] = useState<string>("ALL");

  const handleClaim = async (taskId: string) => {
    setClaimingId(taskId);
    setErrorMessage(null);

    const res = await claimOpenTask(taskId);
    setClaimingId(null);

    if (res.success) {
      setSuccessId(taskId);
      setTimeout(() => {
        setTasks((prev) => prev.filter((t) => t.id !== taskId));
        setSuccessId(null);
        router.refresh();
      }, 1200);
    } else {
      setErrorMessage(res.error || "تعذّر استلام المهمة، يرجى المحاولة مجدداً.");
    }
  };

  const filteredTasks = tasks.filter((task) => {
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !query ||
      task.title.toLowerCase().includes(query) ||
      task.description.toLowerCase().includes(query) ||
      task.parentInitiative.title.toLowerCase().includes(query);

    const matchesPriority =
      selectedPriority === "ALL" || task.priority === selectedPriority;

    return matchesSearch && matchesPriority;
  });

  const getPriorityBadge = (p: TaskPriority) => {
    switch (p) {
      case "URGENT":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <Flame className="w-3 h-3" /> طارئة
          </span>
        );
      case "HIGH":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            مرتفعة
          </span>
        );
      case "MEDIUM":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200">
            متوسطة
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-[#475569] border border-[#E2E8F0]">
            منخفضة
          </span>
        );
    }
  };

  return (
    <div className="space-y-4">
      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center justify-between gap-3">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-xs font-semibold text-rose-700 hover:text-rose-900 shrink-0"
          >
            إغلاق
          </button>
        </div>
      )}

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between p-3.5 rounded-xl bg-white border border-[#E2E8F0] shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search className="absolute start-3 top-2.5 h-4 w-4 text-[#475569]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث بالمهام أو المبادرات أو الكلمات الدلالية..."
            className="w-full rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] ps-9 pe-3 py-2 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <label
            htmlFor="open-tasks-priority"
            className="text-xs font-medium text-[#475569] whitespace-nowrap"
          >
            الأولوية:
          </label>
          <select
            id="open-tasks-priority"
            value={selectedPriority}
            onChange={(e) => setSelectedPriority(e.target.value)}
            className="flex-1 sm:flex-none rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2 text-xs font-medium text-[#0F172A] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
          >
            <option value="ALL">الكل</option>
            <option value="URGENT">طارئة</option>
            <option value="HIGH">مرتفعة</option>
            <option value="MEDIUM">متوسطة</option>
            <option value="LOW">منخفضة</option>
          </select>
        </div>
      </div>

      {/* Cards List */}
      {filteredTasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#CBD5E1] p-12 text-center bg-white">
          <div className="w-12 h-12 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488] flex items-center justify-center mx-auto mb-3">
            <Sparkles className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-[#0F172A] mb-1">
            لا توجد مهام مفتوحة حالياً في بورصة المهام
          </h3>
          <p className="text-xs text-[#475569] max-w-md mx-auto leading-relaxed">
            تم حجز جميع المهام المتاحة وإسنادها للمتطوعين. فور طرح مهام جديدة من
            قبل إدارة الفريق، سيصلك إشعار فوري عبر تليجرام.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTasks.map((task) => {
            const earnedXp = Math.round((task.estimatedHours || 1) * 100);
            const isClaiming = claimingId === task.id;
            const isSuccess = successId === task.id;

            return (
              <div
                key={task.id}
                className={`rounded-2xl border transition-all duration-200 p-5 flex flex-col justify-between bg-white shadow-xs ${
                  isSuccess
                    ? "border-emerald-500 bg-emerald-50/40"
                    : "border-[#E2E8F0] hover:border-[#0D9488]/50 hover:shadow-md"
                }`}
              >
                <div>
                  {/* Card Header */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[11px] font-semibold text-[#0D9488] bg-[#F0FDFA] border border-[#CCFBF1] px-2.5 py-0.5 rounded-md truncate max-w-[180px]">
                      {task.parentInitiative.title}
                    </span>
                    {getPriorityBadge(task.priority)}
                  </div>

                  {/* Title & Description */}
                  <h3 className="text-base font-bold text-[#0F172A] mb-2 line-clamp-2">
                    {task.title}
                  </h3>
                  <p className="text-xs text-[#475569] line-clamp-3 mb-4 leading-relaxed whitespace-pre-line">
                    {task.description}
                  </p>
                </div>

                {/* Card Meta & Action */}
                <div className="space-y-3 pt-3 border-t border-[#E2E8F0]">
                  <div className="flex items-center justify-between text-xs text-[#475569]">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#64748B]" />
                      <span>{task.estimatedHours} ساعة تقديرية</span>
                    </div>
                    <div className="flex items-center gap-1 text-[#0D9488] font-semibold">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>+{earnedXp} نقطة خبرة</span>
                    </div>
                  </div>

                  {task.deadline && (
                    <div className="flex items-center gap-1.5 text-xs text-[#475569]">
                      <Calendar className="w-3.5 h-3.5 text-[#64748B]" />
                      <span>
                        الموعد النهائي:{" "}
                        {new Date(task.deadline).toLocaleDateString("ar-EG", {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => handleClaim(task.id)}
                    disabled={isClaiming || isSuccess}
                    className={`w-full min-h-[44px] py-2.5 px-4 rounded-xl font-semibold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 ${
                      isSuccess
                        ? "bg-emerald-600 text-white"
                        : "bg-[#0D9488] hover:bg-[#0F766E] text-white shadow-xs"
                    }`}
                  >
                    {isSuccess ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>تم استلام المهمة بنجاح</span>
                      </>
                    ) : isClaiming ? (
                      <span>جارٍ استلام المهمة...</span>
                    ) : (
                      <span>استلام المهمة</span>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
