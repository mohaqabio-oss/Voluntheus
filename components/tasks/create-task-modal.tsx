"use client";

import React, { useState, useEffect, useMemo } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  X,
  Clock,
  AlertCircle,
  Repeat,
  Sparkles,
  Layers,
  UserCheck,
  AlertTriangle,
  Check,
  Calendar,
  ListChecks,
  Plus,
} from "lucide-react";
import { createTask } from "@/lib/actions/tasks";
import { TaskPriority } from "@prisma/client";
import { WEEKDAY_LABELS_AR } from "@/lib/arabic-labels";
import { cn } from "@/lib/utils";
import {
  MAX_CHECKLIST_ITEMS,
  SUGGESTED_CHECKLIST_PRESETS,
  type TaskChecklistItem,
} from "@/lib/task-deliverables";

export interface SmartMemberOption {
  id?: string;
  role?: string;
  academicRole?: string;
  departmentId?: string | null;
  department?: { id: string; name: string } | null;
  activeTasksCount?: number;
  user: {
    id: string;
    name: string | null;
    email: string;
    avatarUrl?: string | null;
    busyUntil?: string | Date | null;
    busyReason?: string | null;
    assignedTasks?: { id: string }[];
  };
}

export interface DepartmentOption {
  id: string;
  name: string;
}

interface CreateTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  initiatives: { id: string; title: string }[];
  members: SmartMemberOption[];
  departments?: DepartmentOption[];
  currentUserId?: string;
  onSuccess?: () => void;
}

const TASK_TEMPLATES = [
  {
    id: "event",
    name: "تنظيم وإدارة فعالية ميدانية",
    title: "التنسيق اللوجستي وإدارة موقع الفعالية المجتمعية",
    description:
      "إدارة إعداد الموقع، مكتب تسجيل المتطوعين، توجيه الزوار، وتوزيع المستلزمات والمواد أثناء الفعالية.",
    estimatedHours: "6.0",
    priority: TaskPriority.HIGH,
    priorityLabel: "مرتفعة",
  },
  {
    id: "social",
    name: "صناعة محتوى رقمي وتوعوي",
    title: "إعداد وصياغة محتوى الحملة التوعوية والتصاميم",
    description:
      "صياغة نصوص ترويجية مؤثرة، تنسيق صور الفعالية، وتجهيز مواد النشر عبر المنصات الرقمية وقنوات البث.",
    estimatedHours: "2.0",
    priority: TaskPriority.MEDIUM,
    priorityLabel: "متوسطة",
  },
  {
    id: "research",
    name: "إعداد مسودة بحثية وتقييم ميداني",
    title: "تقييم الاحتياجات الميدانية وإعداد المذكرة التوثيقية",
    description:
      "تجميع الملاحظات الميدانية للمتطوعين، إجراء بحث مكتبي سريع، وصياغة ملخص تنفيذي للمنسقين.",
    estimatedHours: "4.0",
    priority: TaskPriority.MEDIUM,
    priorityLabel: "متوسطة",
  },
];

function isMemberBusy(busyUntil?: string | Date | null): boolean {
  if (!busyUntil) return false;
  const d = busyUntil instanceof Date ? busyUntil : new Date(busyUntil);
  return !Number.isNaN(d.getTime()) && d.getTime() > Date.now();
}

function getActiveTaskCount(member: SmartMemberOption): number {
  if (typeof member.activeTasksCount === "number") return member.activeTasksCount;
  if (Array.isArray(member.user.assignedTasks)) return member.user.assignedTasks.length;
  return 0;
}

export function CreateTaskModal({
  isOpen,
  onClose,
  initiatives,
  members,
  departments = [],
  currentUserId,
  onSuccess,
}: CreateTaskModalProps) {
  const [initiativeId, setInitiativeId] = useState(initiatives[0]?.id || "");
  const [departmentId, setDepartmentId] = useState("");
  const [customInitiative, setCustomInitiative] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [estimatedHours, setEstimatedHours] = useState("4.0");
  const [priority, setPriority] = useState<TaskPriority>(TaskPriority.MEDIUM);
  const [assignedToId, setAssignedToId] = useState("");
  const [deadline, setDeadline] = useState("");
  const [isWeeklyRoutine, setIsWeeklyRoutine] = useState(false);
  const [dayOfWeek, setDayOfWeek] = useState<number>(1);
  const [isOpenShift, setIsOpenShift] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [checklistItems, setChecklistItems] = useState<TaskChecklistItem[]>([]);
  const [newChecklistLabel, setNewChecklistLabel] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const effectiveInitiativeId =
    initiativeId || (initiatives.length > 0 ? initiatives[0].id : "");

  useEffect(() => {
    if (isOpen && initiatives.length > 0) {
      if (!initiativeId || !initiatives.some((i) => i.id === initiativeId)) {
        setInitiativeId(initiatives[0].id);
      }
    }
  }, [isOpen, initiatives, initiativeId]);

  // Filter eligible members by selected department and compute workload metrics
  const enrichedMembers = useMemo(() => {
    const eligible = members.filter((m) => {
      if (m.academicRole === "ADVISOR") return false;
      if (!departmentId) return true;
      const memberDeptId = m.departmentId ?? m.department?.id ?? null;
      return memberDeptId === departmentId;
    });

    return eligible
      .map((m) => {
        const activeCount = getActiveTaskCount(m);
        const busy = isMemberBusy(m.user.busyUntil);
        return {
          ...m,
          activeCount,
          isBusy: busy,
        };
      })
      .sort((a, b) => {
        // Available members first, then lowest active task count
        if (a.isBusy !== b.isBusy) return a.isBusy ? 1 : -1;
        return a.activeCount - b.activeCount;
      });
  }, [members, departmentId]);

  // Top 3 least-loaded available members
  const topRecommendedIds = useMemo(() => {
    return new Set(
      enrichedMembers
        .filter((m) => !m.isBusy)
        .slice(0, 3)
        .map((m) => m.user.id)
    );
  }, [enrichedMembers]);

  // Reset selected assignee if they no longer belong to the newly chosen department
  useEffect(() => {
    if (
      assignedToId &&
      !enrichedMembers.some((m) => m.user.id === assignedToId)
    ) {
      setAssignedToId("");
    }
  }, [assignedToId, enrichedMembers]);

  const handleApplyTemplate = (templateId: string) => {
    setSelectedTemplate(templateId);
    const tmpl = TASK_TEMPLATES.find((t) => t.id === templateId);
    if (tmpl) {
      setTitle(tmpl.title);
      setDescription(tmpl.description);
      setEstimatedHours(tmpl.estimatedHours);
      setPriority(tmpl.priority);
      if (!initiativeId && initiatives.length > 0) {
        setInitiativeId(initiatives[0].id);
      }
      setError(null);
    }
  };

  const handleAiGenerateDescription = async () => {
    if (!title.trim()) return;
    setAiGenerating(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/generate-task", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          initiative:
            customInitiative.trim() ||
            initiatives.find((i) => i.id === effectiveInitiativeId)?.title,
        }),
      });
      const data = await res.json();
      if (data?.description) {
        setDescription(data.description);
      } else if (data?.error) {
        setError(data.error);
      }
    } catch {
      setError("تعذر التوليد الذكي حالياً، يرجى المحاولة مرة أخرى.");
    } finally {
      setAiGenerating(false);
    }
  };

  const resetForm = () => {
    setSelectedTemplate("");
    setTitle("");
    setDescription("");
    setEstimatedHours("4.0");
    setPriority(TaskPriority.MEDIUM);
    setAssignedToId("");
    setDepartmentId("");
    setCustomInitiative("");
    setDeadline("");
    setIsWeeklyRoutine(false);
    setIsOpenShift(false);
    setChecklistItems([]);
    setNewChecklistLabel("");
    setError(null);
  };

  const handleAddChecklistItem = (labelText?: string) => {
    const clean = (labelText ?? newChecklistLabel).trim();
    if (clean.length < 2) return;
    if (checklistItems.length >= MAX_CHECKLIST_ITEMS) return;
    if (checklistItems.some((c) => c.label === clean)) {
      if (!labelText) setNewChecklistLabel("");
      return;
    }
    setChecklistItems((prev) => [
      ...prev,
      { id: `chk-${Date.now()}-${prev.length + 1}`, label: clean },
    ]);
    if (!labelText) setNewChecklistLabel("");
  };

  const handleRemoveChecklistItem = (id: string) => {
    setChecklistItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const targetInitId = effectiveInitiativeId;

    if (!targetInitId) {
      setError("يرجى اختيار المبادرة التابعة لها المهمة.");
      return;
    }
    if (!title.trim()) {
      setError("يرجى إدخال عنوان المهمة.");
      return;
    }
    const hoursNum = parseFloat(estimatedHours);
    if (Number.isNaN(hoursNum) || hoursNum <= 0) {
      setError("يرجى تحديد الساعات التقديرية برقم أكبر من صفر.");
      return;
    }

    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.set("initiativeId", targetInitId);
    formData.set("departmentId", departmentId || "");
    formData.set("title", title.trim());
    formData.set("description", description.trim());
    formData.set("estimatedHours", String(hoursNum));
    formData.set("priority", priority);
    formData.set("assignedToId", isOpenShift ? "" : assignedToId || "");
    formData.set("deadline", deadline || "");
    formData.set("createdById", currentUserId || "");
    formData.set("isWeeklyRoutine", isWeeklyRoutine ? "true" : "false");
    formData.set("dayOfWeek", isWeeklyRoutine ? String(dayOfWeek) : "");
    formData.set("isOpenShift", isOpenShift ? "true" : "false");
    formData.set("initiative", customInitiative.trim());
    if (checklistItems.length > 0) {
      formData.set("checklistItems", JSON.stringify(checklistItems));
    }

    const res = await createTask(formData);
    setLoading(false);

    if (res.success) {
      resetForm();
      onClose();
      if (onSuccess) onSuccess();
    } else {
      setError(res.error || "تعذر إنشاء المهمة، يرجى التحقق من البيانات.");
    }
  };

  return (
    <DialogPrimitive.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px]" />
        <DialogPrimitive.Content
          dir="rtl"
          className={cn(
            "fixed z-50 flex flex-col bg-white text-[#0F172A] shadow-2xl outline-none border-[#E2E8F0]",
            // Mobile: Full-height Bottom Sheet
            "inset-x-0 bottom-0 h-[92dvh] w-full rounded-t-3xl border-t",
            // Tablet & Desktop: Centered Executive Dialog
            "sm:inset-auto sm:left-1/2 sm:top-1/2 sm:h-auto sm:max-h-[90vh] sm:w-[calc(100%-2rem)] sm:max-w-2xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border"
          )}
        >
          {/* Mobile Bottom Sheet Grabber */}
          <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
            <span className="h-1.5 w-12 rounded-full bg-slate-300" />
          </div>

          {/* Sticky Header */}
          <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4 shrink-0">
            <div>
              <DialogPrimitive.Title className="text-lg font-bold text-[#0F172A]">
                إنشاء وتوزيع مهمة جديدة
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="text-xs text-[#475569] mt-0.5">
                حدد القسم والمبادرة، واختر الأنسب للتكليف بناءً على عبء العمل
                الحالي
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close
              aria-label="إغلاق النافذة"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] transition-colors shrink-0"
            >
              <X className="h-5 w-5" />
            </DialogPrimitive.Close>
          </div>

          {/* Scrollable Form Body */}
          <form
            id="create-task-form"
            onSubmit={handleSubmit}
            className="flex-1 overflow-y-auto px-5 py-4 space-y-4 text-start"
          >
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Template Selector */}
            <div className="p-3.5 rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] space-y-1.5">
              <label
                htmlFor="task-template-select"
                className="block text-xs font-bold text-[#0F766E]"
              >
                البدء من قالب مهمة جاهز (اختياري)
              </label>
              <select
                id="task-template-select"
                value={selectedTemplate}
                onChange={(e) => handleApplyTemplate(e.target.value)}
                className="w-full rounded-lg border border-[#CCFBF1] px-3 py-2 text-xs bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488] font-medium"
              >
                <option value="">— اختر قالباً معداً مسبقاً —</option>
                {TASK_TEMPLATES.map((tmpl) => (
                  <option key={tmpl.id} value={tmpl.id}>
                    {tmpl.name} ({tmpl.estimatedHours} ساعة • أولوية{" "}
                    {tmpl.priorityLabel})
                  </option>
                ))}
              </select>
            </div>

            {/* Initiative & Department Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="initiative-select"
                  className="block text-xs font-semibold text-[#0F172A] mb-1.5"
                >
                  المبادرة أو الحملة *
                </label>
                <select
                  id="initiative-select"
                  value={effectiveInitiativeId}
                  onChange={(e) => {
                    setInitiativeId(e.target.value);
                    if (error) setError(null);
                  }}
                  className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                  required
                >
                  {initiatives.length === 0 && (
                    <option value="">لم تُنشأ مبادرات بعد</option>
                  )}
                  {initiatives.map((init) => (
                    <option key={init.id} value={init.id}>
                      {init.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="department-select"
                  className="block text-xs font-semibold text-[#0F172A] mb-1.5 flex items-center gap-1.5"
                >
                  <Layers className="h-3.5 w-3.5 text-[#0D9488]" />
                  <span>القسم المختص (لتصفية الأعضاء)</span>
                </label>
                <select
                  id="department-select"
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                >
                  <option value="">جميع الأقسام</option>
                  {departments.map((dept) => (
                    <option key={dept.id} value={dept.id}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Task Title */}
            <div>
              <label
                htmlFor="task-title-input"
                className="block text-xs font-semibold text-[#0F172A] mb-1.5"
              >
                عنوان المهمة *
              </label>
              <input
                id="task-title-input"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="مثال: إعداد التقرير الميداني الأسبوعي لفريق الإغاثة"
                className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                required
              />
            </div>

            {/* Description + AI Assist */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="task-desc-input"
                  className="block text-xs font-semibold text-[#0F172A]"
                >
                  الوصف والمخرجات المطلوبة
                </label>
                <button
                  type="button"
                  disabled={aiGenerating || !title.trim()}
                  onClick={handleAiGenerateDescription}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg bg-[#F0FDFA] hover:bg-[#CCFBF1] text-[#0F766E] border border-[#CCFBF1] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Sparkles
                    className={cn(
                      "h-3.5 w-3.5 text-[#0D9488]",
                      aiGenerating && "animate-spin"
                    )}
                  />
                  <span>
                    {aiGenerating ? "جارٍ الصياغة الذكية..." : "توليد وصف ذكي"}
                  </span>
                </button>
              </div>
              <textarea
                id="task-desc-input"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="اكتب تفاصيل المهمة والمخرجات المتوقعة بوضوح..."
                className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#0D9488] leading-relaxed"
              />
            </div>

            {/* Hours, Priority, Deadline */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="task-hours-input"
                  className="block text-xs font-semibold text-[#0F172A] mb-1.5"
                >
                  الساعات التقديرية *
                </label>
                <div className="relative">
                  <Clock className="absolute start-3 top-3 h-4 w-4 text-[#64748B]" />
                  <input
                    id="task-hours-input"
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={estimatedHours}
                    onChange={(e) => {
                      setEstimatedHours(e.target.value);
                      if (error) setError(null);
                    }}
                    className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] ps-9 pe-3 py-2 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="task-priority-select"
                  className="block text-xs font-semibold text-[#0F172A] mb-1.5"
                >
                  درجة الأولوية
                </label>
                <select
                  id="task-priority-select"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                >
                  <option value={TaskPriority.LOW}>منخفضة</option>
                  <option value={TaskPriority.MEDIUM}>متوسطة</option>
                  <option value={TaskPriority.HIGH}>مرتفعة</option>
                  <option value={TaskPriority.URGENT}>طارئة</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="task-deadline-input"
                  className="block text-xs font-semibold text-[#0F172A] mb-1.5"
                >
                  الموعد النهائي
                </label>
                <div className="relative">
                  <Calendar className="absolute start-3 top-3 h-4 w-4 text-[#64748B] pointer-events-none" />
                  <input
                    id="task-deadline-input"
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] ps-9 pe-3 py-2 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                  />
                </div>
              </div>
            </div>

            {/* Open Shift Toggle */}
            <label
              htmlFor="open-shift-toggle"
              className="flex items-start justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 cursor-pointer hover:border-[#0D9488]/40 transition-colors"
            >
              <div className="flex items-start gap-2.5">
                <Sparkles className="h-4 w-4 text-[#0D9488] shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs font-bold text-[#0F172A] block">
                    طرح كمهمة مفتوحة للاستلام الذاتي
                  </span>
                  <span className="text-[11px] text-[#475569] block mt-0.5">
                    تظهر في بورصة المهام لجميع الأعضاء مع إشعار فوري عبر تليجرام
                  </span>
                </div>
              </div>
              <input
                id="open-shift-toggle"
                type="checkbox"
                checked={isOpenShift}
                onChange={(e) => {
                  setIsOpenShift(e.target.checked);
                  if (e.target.checked) setAssignedToId("");
                }}
                className="mt-0.5 h-4 w-4 rounded accent-[#0D9488] cursor-pointer shrink-0"
              />
            </label>

            {/* Smart Workload-Aware Assignee Picker */}
            {!isOpenShift && (
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <UserCheck className="h-4 w-4 text-[#0D9488]" />
                    <span className="text-xs font-bold text-[#0F172A]">
                      إسناد ذكي لعضو الفريق
                    </span>
                  </div>
                  <span className="text-[11px] text-[#475569]">
                    {departmentId
                      ? `أعضاء القسم المحدد (${enrichedMembers.length})`
                      : `الأعضاء المتاحون (${enrichedMembers.length})`}
                  </span>
                </div>

                {enrichedMembers.length === 0 ? (
                  <p className="text-xs text-[#64748B] text-center py-3 bg-white rounded-lg border border-dashed border-[#CBD5E1]">
                    لا يوجد أعضاء ضمن القسم المحدد حالياً.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-52 overflow-y-auto pe-1">
                    {/* Option: Unassigned */}
                    <button
                      type="button"
                      onClick={() => setAssignedToId("")}
                      className={cn(
                        "w-full flex items-center justify-between rounded-xl border px-3 py-2 text-xs transition-all cursor-pointer",
                        assignedToId === ""
                          ? "border-[#0D9488] bg-[#F0FDFA] text-[#0F766E] font-bold"
                          : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-slate-50"
                      )}
                    >
                      <span>بدون إسناد مباشر (مهمة عامة داخل الفريق)</span>
                      {assignedToId === "" && (
                        <Check className="h-4 w-4 text-[#0D9488]" />
                      )}
                    </button>

                    {enrichedMembers.map((member) => {
                      const isSelected = assignedToId === member.user.id;
                      const isRecommended = topRecommendedIds.has(
                        member.user.id
                      );
                      const workloadColor =
                        member.activeCount >= 4
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : member.activeCount >= 2
                          ? "bg-amber-50 text-amber-800 border-amber-200"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200";

                      return (
                        <button
                          key={member.user.id}
                          type="button"
                          onClick={() => setAssignedToId(member.user.id)}
                          className={cn(
                            "w-full flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-start transition-all cursor-pointer",
                            isSelected
                              ? "border-[#0D9488] bg-[#F0FDFA] ring-1 ring-[#0D9488]/30"
                              : isRecommended
                              ? "border-teal-200/80 bg-white hover:border-[#0D9488]/60"
                              : "border-[#E2E8F0] bg-white hover:border-slate-300"
                          )}
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F0FDFA] border border-[#CCFBF1] text-xs font-bold text-[#0D9488]">
                              {(member.user.name || member.user.email)
                                .trim()
                                .charAt(0)
                                .toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs font-bold text-[#0F172A] truncate">
                                  {member.user.name || member.user.email}
                                </span>
                                {isRecommended && (
                                  <span className="inline-flex items-center gap-0.5 rounded-full bg-[#0D9488] px-2 py-0.5 text-[10px] font-bold text-white">
                                    مُقترح
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 text-[11px] text-[#475569] mt-0.5">
                                {member.department?.name && (
                                  <span>{member.department.name}</span>
                                )}
                                {member.isBusy && member.user.busyUntil && (
                                  <span className="inline-flex items-center gap-1 text-rose-700 font-semibold">
                                    <AlertTriangle className="h-3 w-3" />
                                    <span>
                                      في إجازة حتى{" "}
                                      {new Date(
                                        member.user.busyUntil
                                      ).toLocaleDateString("ar-EG", {
                                        month: "short",
                                        day: "numeric",
                                      })}
                                    </span>
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={cn(
                                "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums",
                                workloadColor
                              )}
                            >
                              {member.activeCount}{" "}
                              {member.activeCount === 1 ? "مهمة" : "مهام"}
                            </span>
                            {isSelected && (
                              <Check className="h-4 w-4 text-[#0D9488]" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Acceptance Checklist (Optional) */}
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <ListChecks className="h-4 w-4 text-[#0D9488]" />
                  <span className="text-xs font-bold text-[#0F172A]">
                    قائمة معايير القبول (اختياري)
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-[#475569] tabular-nums">
                  {checklistItems.length} / {MAX_CHECKLIST_ITEMS}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_CHECKLIST_PRESETS.map((preset) => {
                  const alreadyAdded = checklistItems.some(
                    (c) => c.label === preset
                  );
                  return (
                    <button
                      key={preset}
                      type="button"
                      disabled={
                        alreadyAdded ||
                        checklistItems.length >= MAX_CHECKLIST_ITEMS
                      }
                      onClick={() => handleAddChecklistItem(preset)}
                      className="rounded-full border border-[#E2E8F0] bg-white hover:border-[#0D9488] hover:text-[#0D9488] px-2.5 py-1 text-[11px] font-medium text-[#475569] disabled:opacity-45 cursor-pointer transition-colors"
                    >
                      + {preset}
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={180}
                  value={newChecklistLabel}
                  onChange={(e) => setNewChecklistLabel(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddChecklistItem();
                    }
                  }}
                  placeholder="أضف شرطاً يلتزم المتطوع بتأكيده قبل التسليم..."
                  className="flex-1 min-h-[38px] rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
                <button
                  type="button"
                  disabled={
                    newChecklistLabel.trim().length < 2 ||
                    checklistItems.length >= MAX_CHECKLIST_ITEMS
                  }
                  onClick={() => handleAddChecklistItem()}
                  className="min-h-[38px] inline-flex items-center gap-1 rounded-xl border border-[#CCFBF1] bg-[#F0FDFA] hover:bg-[#0D9488] hover:text-white px-3 py-1.5 text-xs font-bold text-[#0D9488] disabled:opacity-45 cursor-pointer transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>إضافة</span>
                </button>
              </div>

              {checklistItems.length > 0 && (
                <ul className="space-y-1.5">
                  {checklistItems.map((item, idx) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs text-[#0F172A]"
                    >
                      <span className="truncate">
                        {idx + 1}. {item.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveChecklistItem(item.id)}
                        aria-label="حذف البند"
                        className="text-rose-600 hover:text-rose-700 p-1 cursor-pointer shrink-0"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Sub-tag + Weekly Routine */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="task-sub-tag"
                  className="block text-xs font-semibold text-[#0F172A] mb-1.5"
                >
                  تصنيف فرعي للتقارير (اختياري)
                </label>
                <input
                  id="task-sub-tag"
                  type="text"
                  value={customInitiative}
                  onChange={(e) => setCustomInitiative(e.target.value)}
                  placeholder="مثال: فريق المقالات، الإسناد الميداني..."
                  className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] px-3 py-2 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 flex flex-col justify-center">
                <label
                  htmlFor="weekly-routine-toggle"
                  className="flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <Repeat className="h-4 w-4 text-[#0D9488] shrink-0" />
                    <span className="text-xs font-semibold text-[#0F172A]">
                      مهمة أسبوعية دورية
                    </span>
                  </div>
                  <input
                    id="weekly-routine-toggle"
                    type="checkbox"
                    checked={isWeeklyRoutine}
                    onChange={(e) => setIsWeeklyRoutine(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#0D9488] cursor-pointer"
                  />
                </label>

                {isWeeklyRoutine && (
                  <select
                    value={dayOfWeek}
                    onChange={(e) =>
                      setDayOfWeek(parseInt(e.target.value, 10))
                    }
                    className="mt-2.5 w-full rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                  >
                    {WEEKDAY_LABELS_AR.map((label, idx) => (
                      <option key={idx} value={idx}>
                        تتكرر كل يوم {label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          </form>

          {/* Sticky Footer */}
          <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5 flex items-center justify-end gap-2.5 shrink-0 sm:rounded-b-2xl">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs font-semibold text-[#475569] hover:bg-slate-50 transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              form="create-task-form"
              disabled={loading}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-bold transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
            >
              {loading ? "جارٍ الإنشاء..." : "إنشاء المهمة وإرسال التنبيه"}
            </button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
