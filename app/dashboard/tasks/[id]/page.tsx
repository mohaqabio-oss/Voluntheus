"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Clock,
  Calendar,
  User,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Send,
  Building,
  FileCheck,
  ShieldAlert,
  XCircle,
  RotateCcw,
  Sparkles,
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
import { TaskPriority, TaskStatus, SubmissionStatus, DisputeStatus } from "@prisma/client";

export default function TaskDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const taskId = resolvedParams.id;

  const [task, setTask] = useState<any | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | undefined>(undefined);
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
    const contextRes = await getWorkspaceContext();
    if (contextRes.success && contextRes.data?.user) {
      setCurrentUserId(contextRes.data.user.id);
    }

    const res = await getTaskDetails(taskId);
    if (res.success && res.data) {
      setTask(res.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [taskId]);

  if (loading) {
    return (
      <div className="py-16 text-center text-sm font-mono text-brand-muted animate-pulse">
        Fetching task details and discussion thread...
      </div>
    );
  }

  if (!task) {
    return (
      <div className="py-16 text-center">
        <h2 className="text-lg font-bold text-brand-navy">Task Not Found</h2>
        <Link href="/dashboard/tasks" className="text-xs text-brand-orange hover:underline mt-2 inline-block">
          Return to tasks overview
        </Link>
      </div>
    );
  }

  const isAssignee = Boolean(
    currentUserId && (task.assignedToId === currentUserId || task.assignedTo?.id === currentUserId)
  );
  const isManager = Boolean(
    currentUserId && (task.createdById === currentUserId || task.createdBy?.id === currentUserId || !isAssignee)
  );

  const latestSubmission = task.submissions && task.submissions[0];

  const handleAcceptTask = async () => {
    setActionLoading(true);
    setActionError(null);
    const res = await acceptTask(task.id, currentUserId);
    setActionLoading(false);
    if (res.success) {
      loadData();
    } else {
      setActionError(res.error || "فشل قبول المهمة");
    }
  };

  const handleApproveTask = async () => {
    setActionLoading(true);
    setActionError(null);
    const res = await approveTask({
      taskId: task.id,
      reviewerId: currentUserId,
      reviewerFeedback: "تم اعتماد المهمة وساعات العمل بنجاح",
    });
    setActionLoading(false);
    if (res.success) {
      loadData();
    } else {
      setActionError(res.error || "فشل اعتماد المهمة");
    }
  };

  const handleRequestChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!changesFeedback.trim()) {
      setActionError("يرجى كتابة ملاحظات التعديل المطلوبة");
      return;
    }
    setActionLoading(true);
    setActionError(null);
    const res = await requestTaskChanges({
      taskId: task.id,
      reviewerId: currentUserId,
      feedback: changesFeedback.trim(),
    });
    setActionLoading(false);
    if (res.success) {
      setIsChangesModalOpen(false);
      setChangesFeedback("");
      loadData();
    } else {
      setActionError(res.error || "فشل طلب التعديلات");
    }
  };

  const getStatusBadge = () => {
    switch (task.status) {
      case TaskStatus.ASSIGNED:
        return "bg-indigo-100 text-indigo-800 border-indigo-200";
      case TaskStatus.IN_PROGRESS:
        return "bg-amber-100 text-amber-800 border-amber-200";
      case TaskStatus.IN_REVIEW:
        return "bg-sky-100 text-sky-800 border-sky-200";
      case TaskStatus.COMPLETED:
        return "bg-emerald-100 text-emerald-800 border-emerald-200";
      case TaskStatus.REJECTED:
        return "bg-rose-100 text-rose-800 border-rose-200";
      case TaskStatus.OPEN:
        return "bg-teal-50 text-teal-800 border-teal-200";
      default:
        return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  return (
    <div className="space-y-8">
      {/* Back button & Title Header */}
      <div className="space-y-3">
        <Link
          href="/dashboard/tasks"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-muted hover:text-brand-orange transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Tasks</span>
        </Link>

        {actionError && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between">
            <span>{actionError}</span>
            <button onClick={() => setActionError(null)} className="text-red-500 font-bold hover:underline">
              إغلاق
            </button>
          </div>
        )}

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  task.priority === TaskPriority.URGENT
                    ? "bg-red-100 text-red-800"
                    : task.priority === TaskPriority.HIGH
                    ? "bg-orange-100 text-brand-orange"
                    : "bg-blue-100 text-blue-800"
                }`}
              >
                {task.priority}
              </span>

              <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${getStatusBadge()}`}>
                {task.status.replace("_", " ")}
              </span>

              <span className="text-xs text-brand-muted">
                {(task.parentInitiative?.team?.name || "Voluntheus")} • {(task.initiative || task.parentInitiative?.title || "General")}
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-brand-navy">{task.title}</h1>
          </div>

          {/* Dynamic 4-Step Action Trigger Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Step 1: ASSIGNED (Assignee view) */}
            {task.status === TaskStatus.ASSIGNED && (
              <>
                <button
                  type="button"
                  onClick={handleAcceptTask}
                  disabled={actionLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{actionLoading ? "جاري القبول..." : "Accept Task (قبول المهمة)"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsRejectModalOpen(true)}
                  disabled={actionLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white text-rose-600 px-4 py-2 text-xs font-semibold hover:bg-rose-50 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Reject Task (اعتذار)</span>
                </button>
              </>
            )}

            {/* Step 2: IN_PROGRESS (Assignee view) */}
            {task.status === TaskStatus.IN_PROGRESS && (
              <button
                type="button"
                onClick={() => setIsSubmitModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-orange px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-brand-orange-hover transition-colors cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Submit Work (تسليم العمل وتوثيق الساعات)</span>
              </button>
            )}

            {/* Step 3: IN_REVIEW (Manager view) */}
            {task.status === TaskStatus.IN_REVIEW && isManager && (
              <>
                <button
                  type="button"
                  onClick={() => setIsChangesModalOpen(true)}
                  disabled={actionLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Request Changes (طلب تعديلات)</span>
                </button>
                <button
                  type="button"
                  onClick={handleApproveTask}
                  disabled={actionLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{actionLoading ? "جاري الاعتماد..." : "Approve & Credit Hours (اعتماد)"}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Task Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column (2 cols): Details & Latest Submission */}
        <div className="lg:col-span-2 space-y-6">
          {/* Deliverables & Description Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <h2 className="text-base font-bold text-brand-navy">Task Scope & Guidelines</h2>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
              {task.description}
            </p>
          </div>

          {/* REJECTED Banner if task was rejected */}
          {task.status === TaskStatus.REJECTED && (
            <div className="bg-rose-50 rounded-2xl border border-rose-200 p-6 space-y-2">
              <div className="flex items-center gap-2 font-bold text-rose-800 text-sm">
                <XCircle className="h-5 w-5 text-rose-600" />
                <span>اعتذر المتطوع عن استلام هذه المهمة (Task Rejected)</span>
              </div>
              <p className="text-xs text-slate-700 bg-white p-3 rounded-xl border border-rose-100 leading-relaxed">
                سبب الاعتذار: <span className="font-semibold italic">{task.rejectionReason || "لم يحدد"}</span>
              </p>
            </div>
          )}

          {/* MANAGER REVIEW UI (Step 4: IN_REVIEW) */}
          {task.status === TaskStatus.IN_REVIEW && (
            <div className="bg-white rounded-2xl border-2 border-brand-orange/40 shadow-md p-6 space-y-5 animate-in fade-in duration-200">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-brand-navy flex items-center gap-2">
                  <FileCheck className="h-5 w-5 text-brand-orange" />
                  <span>مراجعة تسليم العمل (Manager Review - In Review)</span>
                </h3>
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-sky-100 text-sky-800 font-mono">
                  قيد المراجعة والتدقيق
                </span>
              </div>

              {/* Prominent Hours Dispute Warning */}
              {task.isHoursDisputed && (
                <div className="p-4 rounded-xl border border-amber-300 bg-amber-50 text-xs space-y-2.5">
                  <div className="flex items-center gap-2 font-bold text-amber-950">
                    <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
                    <span className="text-sm">اعتراض على الساعات المقدرة (Hours Dispute Alert)</span>
                  </div>
                  <div className="grid grid-cols-2 gap-4 bg-white/90 p-3 rounded-lg border border-amber-200">
                    <div>
                      <span className="text-slate-500 block">الساعات المقدرة مسبقاً:</span>
                      <span className="font-bold text-slate-800 font-mono">{task.estimatedHours} س</span>
                    </div>
                    <div>
                      <span className="text-amber-700 font-semibold block">الساعات المطلوبة للاعتماد:</span>
                      <span className="font-bold text-amber-700 text-base font-mono">{task.actualHoursSpent} س</span>
                    </div>
                  </div>
                  <div>
                    <span className="font-semibold text-amber-900 block mb-1">سبب الاعتراض والتباين:</span>
                    <p className="text-slate-700 italic bg-white/80 p-2.5 rounded-lg border border-amber-200 leading-relaxed">
                      "{task.disputeReason || "لم يتم توفير تفاصيل إضافية"}"
                    </p>
                  </div>
                </div>
              )}

              {/* Submission Text & Cloud Link */}
              <div className="space-y-3">
                {task.submissionText && (
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block mb-1">
                      ملاحظات المنجز (Submission Notes):
                    </span>
                    <p className="text-xs text-slate-700 bg-slate-50 p-3.5 rounded-xl border border-slate-200 leading-relaxed whitespace-pre-wrap">
                      {task.submissionText}
                    </p>
                  </div>
                )}

                {task.submissionUrl && (
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block mb-1">
                      رابط مخرجات العمل (Cloud Link):
                    </span>
                    <a
                      href={task.submissionUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-orange-50 border border-orange-200 text-xs font-mono text-brand-orange hover:underline hover:bg-orange-100 transition-colors"
                    >
                      <ExternalLink className="h-4 w-4 shrink-0" />
                      <span className="truncate max-w-md">{task.submissionUrl}</span>
                    </a>
                  </div>
                )}
              </div>

              {/* Manager Actions Section */}
              {isManager && (
                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsChangesModalOpen(true)}
                    disabled={actionLoading}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>طلب تعديلات (Request Changes)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleApproveTask}
                    disabled={actionLoading}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{actionLoading ? "جاري الاعتماد..." : "اعتماد وإيداع الساعات (Approve & Credit Hours)"}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Submission / Verification Audit Block (Legacy Submissions support) */}
          {latestSubmission && task.status !== TaskStatus.IN_REVIEW && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-brand-navy flex items-center gap-2">
                  <FileCheck className="h-4 w-4 text-brand-orange" />
                  <span>سجل الإنجاز والتوثيق (Verification Record)</span>
                </h3>
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                    latestSubmission.status === SubmissionStatus.APPROVED
                      ? "bg-emerald-100 text-emerald-800"
                      : latestSubmission.status === SubmissionStatus.DISPUTED
                      ? "bg-amber-100 text-amber-800"
                      : "bg-sky-100 text-sky-800"
                  }`}
                >
                  {latestSubmission.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                  <span className="text-brand-muted block">Submitted By:</span>
                  <span className="font-semibold text-brand-dark mt-0.5 block">
                    {latestSubmission.volunteer.name || latestSubmission.volunteer.email}
                  </span>
                </div>
                <div>
                  <span className="text-brand-muted block">Claimed Hours:</span>
                  <span className="font-bold text-brand-orange text-sm font-mono mt-0.5 block">
                    {latestSubmission.submittedHours} hrs
                  </span>
                </div>
              </div>

              {latestSubmission.notes && (
                <div>
                  <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider block mb-1">
                    Volunteer Work Notes:
                  </span>
                  <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200">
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

        {/* Right Column (1 col): Metadata & Assigned Volunteer */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5 text-xs">
            <h3 className="font-bold text-brand-navy text-sm uppercase tracking-wider border-b border-slate-100 pb-2">
              Task Metadata
            </h3>

            <div>
              <span className="text-brand-muted block uppercase tracking-wider text-[10px]">Estimated Hours</span>
              <span className="text-base font-bold text-brand-dark font-mono mt-0.5 block">
                {task.estimatedHours} Hours
              </span>
            </div>

            <div>
              <span className="text-brand-muted block uppercase tracking-wider text-[10px]">Assigned Volunteer</span>
              <div className="flex items-center gap-2 mt-1">
                <div className="h-7 w-7 rounded-full bg-brand-navy text-white font-bold flex items-center justify-center text-[10px]">
                  {(task.assignedTo?.name || task.assignedTo?.email || "U").substring(0, 2).toUpperCase()}
                </div>
                <div>
                  <span className="font-bold text-brand-dark block text-xs">
                    {task.assignedTo?.name || task.assignedTo?.email || "Unassigned"}
                  </span>
                  {task.assignedTo?.telegramChatId && (
                    <span className="text-[10px] text-sky-600 font-mono">Telegram Linked</span>
                  )}
                </div>
              </div>
            </div>

            <div>
              <span className="text-brand-muted block uppercase tracking-wider text-[10px]">Target Deadline</span>
              <span className="font-semibold text-brand-dark mt-0.5 block font-mono">
                {task.deadline ? new Date(task.deadline).toLocaleDateString() : "No deadline specified"}
              </span>
            </div>

            <div>
              <span className="text-brand-muted block uppercase tracking-wider text-[10px]">Created By</span>
              <span className="font-medium text-slate-700 mt-0.5 block">
                {task.createdBy?.name || task.createdBy?.email || "System"}
              </span>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <span className="text-[11px] text-slate-400 font-mono">
                Created: {new Date(task.createdAt).toLocaleDateString()}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150" dir="rtl">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 text-brand-dark text-start">
            <h3 className="text-base font-bold text-brand-navy mb-2">طلب تعديلات على العمل المسلم</h3>
            <p className="text-xs text-brand-muted mb-4">
              سيتم إعادة المهمة إلى حالة "قيد التنفيذ" (IN_PROGRESS) مع إرسال ملاحظاتك إلى المتطوع.
            </p>
            <form onSubmit={handleRequestChanges} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  الملاحظات والتعديلات المطلوبة *
                </label>
                <textarea
                  value={changesFeedback}
                  onChange={(e) => setChangesFeedback(e.target.value)}
                  rows={3}
                  placeholder="حدد ما ينبغي تعديله أو إضافته بدقة..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  required
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsChangesModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-lg bg-brand-orange text-white text-xs font-semibold hover:bg-brand-orange-hover shadow-sm disabled:opacity-50"
                >
                  {actionLoading ? "جاري الإرسال..." : "إرسال طلب التعديل"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dispute Resolution Modal (for legacy disputes) */}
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
