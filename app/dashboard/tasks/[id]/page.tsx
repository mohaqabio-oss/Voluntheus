"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Send,
  FileCheck,
  XCircle,
  RotateCcw,
} from "lucide-react";
import {
  getTaskDetails,
  acceptTask,
  approveTask,
  requestTaskChanges,
} from "@/lib/actions/tasks";
import { getWorkspaceContext } from "@/lib/actions/teams";
import { SubmitWorkModal } from "@/components/tasks/submit-work-modal";
import { RejectTaskModal } from "@/components/tasks/reject-task-modal";
import { DisputeResolutionModal } from "@/components/tasks/dispute-resolution-modal";
import { TaskCommentThread } from "@/components/tasks/task-comment-thread";
import {
  formatArabicDate,
  getTaskPriorityLabel,
  getTaskPriorityStyle,
  getTaskStatusLabel,
  getTaskStatusStyle,
  SUBMISSION_STATUS_LABELS,
} from "@/lib/arabic-labels";
import { TaskStatus, SubmissionStatus } from "@prisma/client";

function getSafeExternalUrl(raw?: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export default function TaskDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const taskId = resolvedParams.id;

  const [task, setTask] = useState<any | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | undefined>(undefined);
  const [canReview, setCanReview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [isDisputeModalOpen, setIsDisputeModalOpen] = useState(false);
  const [isChangesModalOpen, setIsChangesModalOpen] = useState(false);
  const [changesFeedback, setChangesFeedback] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const contextRes = await getWorkspaceContext();
      if (contextRes.success && contextRes.data?.user) {
        setCurrentUserId(contextRes.data.user.id);
      }

      const res = await getTaskDetails(taskId);
      if (res.success && res.data) {
        setTask(res.data);
        setCanReview(Boolean((res as any).permissions?.canReview));
      } else {
        setTask(null);
        setCanReview(false);
      }
    } catch {
      setActionError("تعذر تحميل تفاصيل المهمة. يرجى المحاولة مرة أخرى.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [taskId]);

  if (loading) {
    return (
      <div
        dir="rtl"
        className="py-16 text-center text-sm font-medium text-[#475569] animate-pulse"
      >
        جاري تحميل تفاصيل المهمة وسجل النقاش...
      </div>
    );
  }

  if (!task) {
    return (
      <div dir="rtl" className="py-16 text-center space-y-2">
        <h2 className="text-lg font-bold text-[#0F172A]">المهمة غير موجودة</h2>
        <Link
          href="/dashboard/tasks"
          prefetch={false}
          className="text-xs font-semibold text-[#0D9488] hover:underline inline-block"
        >
          العودة إلى قائمة المهام
        </Link>
      </div>
    );
  }

  const isAssignee = Boolean(
    currentUserId &&
      (task.assignedToId === currentUserId || task.assignedTo?.id === currentUserId)
  );
  const isManager = canReview;

  const latestSubmission = task.submissions && task.submissions[0];
  const safeSubmissionUrl = getSafeExternalUrl(task.submissionUrl);

  const handleAcceptTask = async () => {
    setActionLoading(true);
    setActionError(null);
    try {
      const res = await acceptTask(task.id);
      if (res.success) {
        await loadData();
      } else {
        setActionError(res.error || "فشل قبول المهمة.");
      }
    } catch {
      setActionError("تعذر الاتصال بالخادم أثناء قبول المهمة.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleApproveTask = async () => {
    setActionLoading(true);
    setActionError(null);
    try {
      const res = await approveTask({
        taskId: task.id,
        submissionId: latestSubmission?.id,
        reviewerFeedback: "تم اعتماد المهمة وساعات العمل بنجاح.",
      });
      if (res.success) {
        await loadData();
      } else {
        setActionError(res.error || "فشل اعتماد المهمة.");
      }
    } catch {
      setActionError("تعذر الاتصال بالخادم أثناء اعتماد المهمة.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!changesFeedback.trim()) {
      setActionError("يرجى كتابة ملاحظات التعديل المطلوبة.");
      return;
    }
    setActionLoading(true);
    setActionError(null);
    try {
      const res = await requestTaskChanges({
        taskId: task.id,
        feedback: changesFeedback.trim(),
      });
      if (res.success) {
        setIsChangesModalOpen(false);
        setChangesFeedback("");
        await loadData();
      } else {
        setActionError(res.error || "فشل طلب التعديلات.");
      }
    } catch {
      setActionError("تعذر الاتصال بالخادم أثناء إرسال طلب التعديل.");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div dir="rtl" className="space-y-8">
      {/* Back button & Title Header */}
      <div className="space-y-3">
        <Link
          href="/dashboard/tasks"
          prefetch={false}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#0D9488] transition-colors"
        >
          <ArrowRight className="h-3.5 w-3.5" />
          <span>العودة إلى المهام</span>
        </Link>

        {actionError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center justify-between gap-3">
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="text-rose-600 font-bold hover:underline shrink-0"
            >
              إغلاق
            </button>
          </div>
        )}

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E2E8F0] pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${getTaskPriorityStyle(
                  task.priority
                )}`}
              >
                {getTaskPriorityLabel(task.priority)}
              </span>

              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${getTaskStatusStyle(
                  task.status
                )}`}
              >
                {getTaskStatusLabel(task.status)}
              </span>

              <span className="text-xs text-[#475569]">
                {task.parentInitiative?.team?.name || "فولنثيوس"} •{" "}
                {task.initiative || task.parentInitiative?.title || "عام"}
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
              {task.title}
            </h1>
          </div>

          {/* Role-Scoped Action Trigger Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Step 1: ASSIGNED (Strictly Assignee Only) */}
            {task.status === TaskStatus.ASSIGNED && isAssignee && (
              <>
                <button
                  type="button"
                  onClick={handleAcceptTask}
                  disabled={actionLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{actionLoading ? "جاري القبول..." : "قبول المهمة"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsRejectModalOpen(true)}
                  disabled={actionLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white text-rose-600 px-4 py-2 text-xs font-semibold hover:bg-rose-50 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>اعتذار عن المهمة</span>
                </button>
              </>
            )}

            {/* Step 2: IN_PROGRESS (Strictly Assignee Only) */}
            {task.status === TaskStatus.IN_PROGRESS && isAssignee && (
              <button
                type="button"
                onClick={() => setIsSubmitModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#0F766E] transition-colors cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                <span>تسليم العمل وتوثيق الساعات</span>
              </button>
            )}

            {/* Step 3: IN_REVIEW (Strictly Verified Reviewer Only) */}
            {task.status === TaskStatus.IN_REVIEW && isManager && (
              <>
                <button
                  type="button"
                  onClick={() => setIsChangesModalOpen(true)}
                  disabled={actionLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>طلب تعديلات</span>
                </button>
                <button
                  type="button"
                  onClick={handleApproveTask}
                  disabled={actionLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{actionLoading ? "جاري الاعتماد..." : "اعتماد وإيداع الساعات"}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Task Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Column (2 cols): Details & Latest Submission */}
        <div className="lg:col-span-2 space-y-6">
          {/* Deliverables & Description Card */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0F172A]">نطاق المهمة وإرشادات التنفيذ</h2>
            <p className="text-sm text-[#334155] leading-relaxed whitespace-pre-wrap">
              {task.description}
            </p>
          </div>

          {/* REJECTED Banner */}
          {task.status === TaskStatus.REJECTED && (
            <div className="bg-rose-50 rounded-2xl border border-rose-200 p-6 space-y-2">
              <div className="flex items-center gap-2 font-bold text-rose-800 text-sm">
                <XCircle className="h-5 w-5 text-rose-600" />
                <span>اعتذر المتطوع عن استلام هذه المهمة</span>
              </div>
              <p className="text-xs text-[#334155] bg-white p-3 rounded-xl border border-rose-100 leading-relaxed">
                سبب الاعتذار:{" "}
                <span className="font-semibold">{task.rejectionReason || "لم يُحدد"}</span>
              </p>
            </div>
          )}

          {/* Review Block (Step 4: IN_REVIEW) */}
          {task.status === TaskStatus.IN_REVIEW && (
            <div className="bg-white rounded-2xl border border-[#CCFBF1] shadow-xs p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                <h3 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
                  <FileCheck className="h-5 w-5 text-[#0D9488]" />
                  <span>مراجعة تسليم العمل</span>
                </h3>
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-700">
                  قيد المراجعة والتدقيق
                </span>
              </div>

              {/* Hours Dispute Warning */}
              {task.isHoursDisputed && (
                <div className="p-4 rounded-xl border border-amber-300 bg-amber-50 text-xs space-y-2.5">
                  <div className="flex items-center gap-2 font-bold text-amber-950">
                    <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
                    <span className="text-sm">تنبيه اعتراض على الساعات المقدّرة</span>
                  </div>
                  <div className="grid grid-cols-2 gap-4 bg-white/90 p-3 rounded-lg border border-amber-200">
                    <div>
                      <span className="text-[#475569] block">الساعات المقدرة مسبقاً:</span>
                      <span className="font-bold text-[#0F172A] tabular-nums">
                        {task.estimatedHours} ساعة
                      </span>
                    </div>
                    <div>
                      <span className="text-amber-700 font-semibold block">
                        الساعات المطلوبة للاعتماد:
                      </span>
                      <span className="font-bold text-amber-700 text-base tabular-nums">
                        {task.actualHoursSpent} ساعة
                      </span>
                    </div>
                  </div>
                  <div>
                    <span className="font-semibold text-amber-900 block mb-1">
                      سبب الاعتراض والتباين:
                    </span>
                    <p className="text-[#334155] bg-white/80 p-2.5 rounded-lg border border-amber-200 leading-relaxed">
                      «{task.disputeReason || "لم يتم توفير تفاصيل إضافية"}»
                    </p>
                  </div>
                </div>
              )}

              {/* Submission Text & Cloud Link */}
              <div className="space-y-3">
                {task.submissionText && (
                  <div>
                    <span className="text-xs font-bold text-[#334155] block mb-1">
                      ملاحظات التسليم:
                    </span>
                    <p className="text-xs text-[#334155] bg-[#F8FAFC] p-3.5 rounded-xl border border-[#E2E8F0] leading-relaxed whitespace-pre-wrap">
                      {task.submissionText}
                    </p>
                  </div>
                )}

                {safeSubmissionUrl && (
                  <div>
                    <span className="text-xs font-bold text-[#334155] block mb-1">
                      رابط مخرجات العمل:
                    </span>
                    <a
                      href={safeSubmissionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] text-xs font-semibold text-[#0D9488] hover:underline hover:bg-teal-50 transition-colors"
                    >
                      <ExternalLink className="h-4 w-4 shrink-0" />
                      <span className="truncate max-w-md" dir="ltr">
                        {safeSubmissionUrl}
                      </span>
                    </a>
                  </div>
                )}
              </div>

              {/* Reviewer Actions Section */}
              {isManager && (
                <div className="pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsChangesModalOpen(true)}
                    disabled={actionLoading}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-[#0F172A] hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>طلب تعديلات</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleApproveTask}
                    disabled={actionLoading}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>
                      {actionLoading ? "جاري الاعتماد..." : "اعتماد وإيداع الساعات"}
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Submission / Verification Audit Block */}
          {latestSubmission && task.status !== TaskStatus.IN_REVIEW && (
            <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                <h3 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
                  <FileCheck className="h-4 w-4 text-[#0D9488]" />
                  <span>سجل الإنجاز والتوثيق</span>
                </h3>
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                    latestSubmission.status === SubmissionStatus.APPROVED
                      ? "bg-emerald-100 text-emerald-800"
                      : latestSubmission.status === SubmissionStatus.DISPUTED
                      ? "bg-amber-100 text-amber-800"
                      : "bg-sky-100 text-sky-800"
                  }`}
                >
                  {SUBMISSION_STATUS_LABELS[latestSubmission.status as SubmissionStatus] ||
                    "بانتظار المراجعة"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs bg-[#F8FAFC] p-4 rounded-xl border border-[#E2E8F0]">
                <div>
                  <span className="text-[#475569] block">مُسلِّم العمل:</span>
                  <span className="font-semibold text-[#0F172A] mt-0.5 block">
                    {latestSubmission.volunteer.name || latestSubmission.volunteer.email}
                  </span>
                </div>
                <div>
                  <span className="text-[#475569] block">الساعات المسجلة:</span>
                  <span className="font-bold text-[#0D9488] text-sm tabular-nums mt-0.5 block">
                    {latestSubmission.submittedHours} ساعة
                  </span>
                </div>
              </div>

              {latestSubmission.notes && (
                <div>
                  <span className="text-xs font-semibold text-[#334155] block mb-1">
                    ملاحظات المنجز:
                  </span>
                  <p className="text-xs text-[#334155] bg-[#F8FAFC] p-3 rounded-xl border border-[#E2E8F0]">
                    {latestSubmission.notes}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Contextual Discussion Thread */}
          <TaskCommentThread
            taskId={task.id}
            comments={task.comments || []}
            currentUserId={currentUserId}
            onCommentAdded={loadData}
          />
        </div>

        {/* Metadata Sidebar Column */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs p-6 space-y-5 text-xs">
            <h3 className="font-bold text-[#0F172A] text-sm border-b border-[#E2E8F0] pb-2">
              بيانات المهمة
            </h3>

            <div>
              <span className="text-[#475569] block text-[11px]">الساعات التقديرية</span>
              <span className="text-base font-bold text-[#0F172A] tabular-nums mt-0.5 block">
                {task.estimatedHours} ساعة
              </span>
            </div>

            <div>
              <span className="text-[#475569] block text-[11px]">العضو المكلف</span>
              <div className="flex items-center gap-2 mt-1">
                <div className="h-7 w-7 rounded-full bg-[#0D9488] text-white font-bold flex items-center justify-center text-[11px] shrink-0">
                  {(task.assignedTo?.name || task.assignedTo?.email || "؟")
                    .trim()
                    .substring(0, 1)}
                </div>
                <div className="min-w-0">
                  <span className="font-bold text-[#0F172A] block text-xs truncate">
                    {task.assignedTo?.name || task.assignedTo?.email || "غير مسندة"}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <span className="text-[#475569] block text-[11px]">الموعد النهائي</span>
              <span className="font-semibold text-[#0F172A] mt-0.5 block tabular-nums">
                {task.deadline ? formatArabicDate(task.deadline) : "غير محدد"}
              </span>
            </div>

            <div>
              <span className="text-[#475569] block text-[11px]">منشئ المهمة</span>
              <span className="font-medium text-[#334155] mt-0.5 block">
                {task.createdBy?.name || task.createdBy?.email || "النظام"}
              </span>
            </div>

            <div className="pt-2 border-t border-[#E2E8F0]">
              <span className="text-[11px] text-[#64748B]">
                تاريخ الإنشاء: {formatArabicDate(task.createdAt)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Volunteer Submit Modal */}
      <SubmitWorkModal
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
        task={{
          id: task.id,
          title: task.title,
          estimatedHours: task.estimatedHours,
        }}
        volunteerId={task.assignedToId || currentUserId || ""}
        onSuccess={loadData}
      />

      {/* Reject Task Modal */}
      <RejectTaskModal
        isOpen={isRejectModalOpen}
        onClose={() => setIsRejectModalOpen(false)}
        taskId={task.id}
        taskTitle={task.title}
        userId={currentUserId}
        onSuccess={loadData}
      />

      {/* Request Changes Modal */}
      {isChangesModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          dir="rtl"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-[#E2E8F0] text-[#0F172A] text-start">
            <h3 className="text-base font-bold text-[#0F172A] mb-2">
              طلب تعديلات على العمل المسلّم
            </h3>
            <p className="text-xs text-[#475569] mb-4">
              ستُعاد المهمة إلى حالة «قيد التنفيذ» مع إرسال ملاحظاتك إلى المتطوع.
            </p>
            <form onSubmit={handleRequestChanges} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  الملاحظات والتعديلات المطلوبة *
                </label>
                <textarea
                  value={changesFeedback}
                  onChange={(e) => setChangesFeedback(e.target.value)}
                  rows={3}
                  placeholder="حدد ما ينبغي تعديله أو إضافته بدقة..."
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                  required
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setIsChangesModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#E2E8F0] text-xs font-medium text-[#334155] hover:bg-slate-50"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-lg bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E] shadow-sm disabled:opacity-50"
                >
                  {actionLoading ? "جاري الإرسال..." : "إرسال طلب التعديل"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dispute Resolution Modal */}
      {latestSubmission && (
        <DisputeResolutionModal
          isOpen={isDisputeModalOpen}
          onClose={() => setIsDisputeModalOpen(false)}
          submission={{
            id: latestSubmission.id,
            submittedHours: latestSubmission.submittedHours,
            disputeReason: latestSubmission.disputeReason,
            volunteer: latestSubmission.volunteer,
            task: {
              title: task.title,
              estimatedHours: task.estimatedHours,
            },
          }}
          reviewerId={currentUserId}
          onSuccess={loadData}
        />
      )}
    </div>
  );
}
