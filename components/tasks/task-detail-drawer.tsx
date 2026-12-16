"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  X,
  Clock,
  Calendar,
  User,
  Layers,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Send,
  MessageSquare,
  AlertCircle,
  RotateCcw,
} from "lucide-react";
import {
  getTaskDetails,
  acceptTask,
  rejectTask,
  approveTask,
  requestTaskChanges,
} from "@/lib/actions/tasks";
import { SubmitWorkModal } from "@/components/tasks/submit-work-modal";
import {
  AcceptanceChecklistDisplay,
  DeliverableLinksList,
  StructuredReportBox,
} from "@/components/tasks/deliverables-display";
import {
  parseChecklistItems,
  parseDeliverableLinks,
} from "@/lib/task-deliverables";
import {
  formatArabicDate,
  getTaskPriorityLabel,
  getTaskPriorityStyle,
  getTaskStatusLabel,
  getTaskStatusStyle,
} from "@/lib/arabic-labels";

interface TaskDetailDrawerProps {
  taskId: string | null;
  onClose: () => void;
  currentUserId: string;
  isAdmin: boolean;
  onMutated?: () => void;
}

export function TaskDetailDrawer({
  taskId,
  onClose,
  currentUserId,
  isAdmin,
  onMutated,
}: TaskDetailDrawerProps) {
  const router = useRouter();
  const [task, setTask] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [showChangesBox, setShowChangesBox] = useState(false);
  const [changesFeedback, setChangesFeedback] = useState("");
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  const loadDetails = async (id: string) => {
    setLoading(true);
    setError(null);
    const res = await getTaskDetails(id);
    if (res.success && res.data) {
      setTask(res.data);
    } else {
      setError(res.error || "تعذر تحميل تفاصيل المهمة.");
      setTask(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (taskId) {
      setShowRejectBox(false);
      setRejectReason("");
      setShowChangesBox(false);
      setChangesFeedback("");
      loadDetails(taskId);
    } else {
      setTask(null);
    }
  }, [taskId]);

  const handleAfterMutation = async () => {
    if (taskId) {
      await loadDetails(taskId);
    }
    router.refresh();
    if (onMutated) onMutated();
  };

  const handleAccept = async () => {
    if (!task) return;
    setBusy(true);
    setError(null);
    const res = await acceptTask(task.id);
    setBusy(false);
    if (!res.success) {
      setError(res.error || "تعذر قبول المهمة.");
      return;
    }
    await handleAfterMutation();
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!task || !rejectReason.trim()) return;
    setBusy(true);
    setError(null);
    const res = await rejectTask(task.id, rejectReason.trim());
    setBusy(false);
    if (!res.success) {
      setError(res.error || "تعذر الاعتذار عن المهمة.");
      return;
    }
    setShowRejectBox(false);
    setRejectReason("");
    await handleAfterMutation();
  };

  const handleApprove = async () => {
    if (!task) return;
    setBusy(true);
    setError(null);
    const res = await approveTask({
      taskId: task.id,
      reviewerFeedback: "تم الاعتماد من لوحة تفاصيل المهمة",
    });
    setBusy(false);
    if (!res.success) {
      setError(res.error || "تعذر اعتماد المهمة.");
      return;
    }
    await handleAfterMutation();
  };

  const handleRequestChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!task || !changesFeedback.trim()) return;
    setBusy(true);
    setError(null);
    const res = await requestTaskChanges({
      taskId: task.id,
      feedback: changesFeedback.trim(),
    });
    setBusy(false);
    if (!res.success) {
      setError(res.error || "تعذر إرسال ملاحظات التعديل.");
      return;
    }
    setShowChangesBox(false);
    setChangesFeedback("");
    await handleAfterMutation();
  };

  const isAssignee = Boolean(task && task.assignedToId === currentUserId);

  return (
    <>
      <DialogPrimitive.Root
        open={Boolean(taskId)}
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-slate-900/35 backdrop-blur-[2px]" />
          <DialogPrimitive.Content
            dir="rtl"
            className="fixed inset-y-0 left-0 z-50 flex w-full max-w-xl flex-col bg-white border-e border-[#E2E8F0] shadow-2xl outline-none text-[#0F172A]"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4 shrink-0 bg-[#F8FAFC]">
              <div className="min-w-0">
                <DialogPrimitive.Title className="text-base font-bold text-[#0F172A] truncate">
                  {task?.title || "تفاصيل المهمة"}
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="text-xs text-[#475569] truncate">
                  {task?.parentInitiative?.title || "معاينة سريعة وإجراءات فورية"}
                </DialogPrimitive.Description>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {taskId && (
                  <Link
                    href={`/dashboard/tasks/${taskId}`}
                    prefetch={false}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-semibold text-[#0F172A] hover:border-[#0D9488] hover:text-[#0D9488] transition-colors"
                  >
                    <span>الصفحة الكاملة</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                )}
                <DialogPrimitive.Close
                  aria-label="إغلاق اللوحة"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#475569] hover:bg-slate-200/70 hover:text-[#0F172A] transition-colors"
                >
                  <X className="h-5 w-5" />
                </DialogPrimitive.Close>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {loading && (
                <div className="space-y-4 animate-pulse">
                  <div className="h-6 w-40 rounded bg-slate-200" />
                  <div className="h-24 rounded-xl bg-slate-100" />
                  <div className="grid grid-cols-2 gap-3">
                    <div className="h-16 rounded-xl bg-slate-100" />
                    <div className="h-16 rounded-xl bg-slate-100" />
                  </div>
                </div>
              )}

              {!loading && task && (
                <>
                  {/* Badges */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full ${getTaskStatusStyle(
                        task.status
                      )}`}
                    >
                      {getTaskStatusLabel(task.status)}
                    </span>
                    <span
                      className={`text-xs font-semibold px-2.5 py-1 rounded-full ${getTaskPriorityStyle(
                        task.priority
                      )}`}
                    >
                      أولوية {getTaskPriorityLabel(task.priority)}
                    </span>
                    {task.department?.name && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569]">
                        <Layers className="h-3.5 w-3.5 text-[#0D9488]" />
                        <span>{task.department.name}</span>
                      </span>
                    )}
                  </div>

                  {/* Description */}
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-1.5">
                    <h4 className="text-xs font-bold text-[#475569]">
                      الوصف والمخرجات
                    </h4>
                    <p className="text-sm text-[#0F172A] leading-relaxed whitespace-pre-line">
                      {task.description || "لا يوجد وصف تفصيلي لهذه المهمة."}
                    </p>
                  </div>

                  {/* Acceptance Checklist */}
                  <AcceptanceChecklistDisplay
                    items={parseChecklistItems(task.checklistItems)}
                    isSubmittedOrCompleted={
                      task.status === "IN_REVIEW" || task.status === "COMPLETED"
                    }
                  />

                  {/* Metadata Grid */}
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5 space-y-1">
                      <span className="text-[#475569] flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-[#0D9488]" />
                        <span>المكلّف بالمهمة</span>
                      </span>
                      <p className="font-bold text-[#0F172A] truncate">
                        {task.assignedTo?.name ||
                          task.assignedTo?.email ||
                          "غير مسندة بعد"}
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5 space-y-1">
                      <span className="text-[#475569] flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-[#0D9488]" />
                        <span>الساعات التقديرية</span>
                      </span>
                      <p className="font-bold text-[#0F172A] tabular-nums">
                        {task.estimatedHours} ساعة
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5 space-y-1">
                      <span className="text-[#475569] flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[#0D9488]" />
                        <span>الموعد النهائي</span>
                      </span>
                      <p className="font-bold text-[#0F172A]">
                        {formatArabicDate(task.deadline)}
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5 space-y-1">
                      <span className="text-[#475569] flex items-center gap-1.5">
                        <MessageSquare className="h-3.5 w-3.5 text-[#0D9488]" />
                        <span>النقاش والتعليقات</span>
                      </span>
                      <p className="font-bold text-[#0F172A] tabular-nums">
                        {task.comments?.length || 0} تعليق
                      </p>
                    </div>
                  </div>

                  {/* Quick Workflow Actions */}
                  {(isAssignee || isAdmin) && (
                    <div className="rounded-xl border border-[#CCFBF1] bg-[#F0FDFA] p-4 space-y-3">
                      <h4 className="text-xs font-bold text-[#0F766E]">
                        الإجراءات السريعة
                      </h4>

                      <div className="flex flex-wrap gap-2">
                        {isAssignee && task.status === "ASSIGNED" && (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={handleAccept}
                              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-bold text-white hover:bg-[#0F766E] disabled:opacity-50 cursor-pointer"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              <span>قبول والبدء بالتنفيذ</span>
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setShowRejectBox((v) => !v)}
                              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50 cursor-pointer"
                            >
                              <XCircle className="h-4 w-4" />
                              <span>الاعتذار عن المهمة</span>
                            </button>
                          </>
                        )}

                        {isAssignee && task.status === "IN_PROGRESS" && (
                          <button
                            type="button"
                            onClick={() => setShowSubmitModal(true)}
                            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-bold text-white hover:bg-[#0F766E] cursor-pointer"
                          >
                            <Send className="h-4 w-4" />
                            <span>تسليم العمل وإرسال للمراجعة</span>
                          </button>
                        )}

                        {isAdmin && task.status === "IN_REVIEW" && (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={handleApprove}
                              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-bold text-white hover:bg-[#0F766E] disabled:opacity-50 cursor-pointer"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              <span>اعتماد وتوثيق الساعات</span>
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setShowChangesBox((v) => !v)}
                              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-white px-4 py-2 text-xs font-bold text-amber-800 hover:bg-amber-50 cursor-pointer"
                            >
                              <RotateCcw className="h-4 w-4" />
                              <span>طلب تعديل</span>
                            </button>
                          </>
                        )}
                      </div>

                      {showRejectBox && (
                        <form onSubmit={handleReject} className="space-y-2 pt-2">
                          <textarea
                            rows={2}
                            value={rejectReason}
                            onChange={(e) => setRejectReason(e.target.value)}
                            placeholder="اذكر سبب الاعتذار ليتم إسناد المهمة لمتطوع آخر..."
                            className="w-full rounded-xl border border-[#E2E8F0] bg-white p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                            required
                          />
                          <button
                            type="submit"
                            disabled={busy}
                            className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                          >
                            تأكيد الاعتذار
                          </button>
                        </form>
                      )}

                      {showChangesBox && (
                        <form
                          onSubmit={handleRequestChanges}
                          className="space-y-2 pt-2"
                        >
                          <textarea
                            rows={2}
                            value={changesFeedback}
                            onChange={(e) => setChangesFeedback(e.target.value)}
                            placeholder="اكتب ملاحظات التعديل المطلوبة من المتطوع..."
                            className="w-full rounded-xl border border-[#E2E8F0] bg-white p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                            required
                          />
                          <button
                            type="submit"
                            disabled={busy}
                            className="px-4 py-2 rounded-lg bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
                          >
                            إرسال طلب التعديل
                          </button>
                        </form>
                      )}
                    </div>
                  )}

                  {/* Latest Submission Summary */}
                  {((task.submissions && task.submissions.length > 0) ||
                    task.submissionText ||
                    task.submissionUrl) && (
                    <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-xs font-bold text-[#0F172A]">
                          آخر تسليم مسجل
                        </h4>
                        {task.submissions?.[0] && (
                          <span className="rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-2.5 py-0.5 text-[11px] font-bold text-[#0D9488] tabular-nums">
                            {task.submissions[0].submittedHours} ساعة مقدمة
                          </span>
                        )}
                      </div>

                      <StructuredReportBox
                        report={
                          task.submissions?.[0]?.structuredReport ||
                          task.submissions?.[0]?.notes ||
                          task.submissionText
                        }
                      />

                      <DeliverableLinksList
                        links={parseDeliverableLinks(
                          task.submissions?.[0]?.deliverableLinks,
                          task.submissions?.[0]?.links ||
                            (task.submissionUrl ? [task.submissionUrl] : [])
                        )}
                      />
                    </div>
                  )}
                </>
              )}
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      {task && showSubmitModal && (
        <SubmitWorkModal
          isOpen={showSubmitModal}
          onClose={() => setShowSubmitModal(false)}
          task={{
            id: task.id,
            title: task.title,
            estimatedHours: task.estimatedHours,
            checklistItems: parseChecklistItems(task.checklistItems),
          }}
          teamDriveFolderUrl={task.parentInitiative?.team?.driveFolderUrl || null}
          volunteerId={currentUserId}
          onSuccess={() => {
            setShowSubmitModal(false);
            handleAfterMutation();
          }}
        />
      )}
    </>
  );
}
