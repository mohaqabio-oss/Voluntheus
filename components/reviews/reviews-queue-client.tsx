"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  FileCheck,
  ShieldAlert,
  ThumbsDown,
  AlertCircle,
  Clock,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  approveSubmission,
  approveTask,
  rejectSubmission,
  requestTaskChanges,
} from "@/lib/actions/tasks";
import { DisputeResolutionModal } from "@/components/tasks/dispute-resolution-modal";
import { TaskDetailDrawer } from "@/components/tasks/task-detail-drawer";
import { formatArabicDate } from "@/lib/arabic-labels";

export interface ReviewQueueItem {
  kind: "SUBMISSION" | "TASK_ONLY";
  id: string;
  taskId: string;
  taskTitle: string;
  initiativeTitle: string;
  volunteerName: string;
  volunteerEmail: string;
  volunteerAvatarUrl: string | null;
  hoursClaimed: number;
  estimatedHours: number;
  notes: string | null;
  links: string[];
  submittedAt: string | null;
}

export interface DisputeQueueItem {
  id: string;
  taskId: string;
  submittedHours: number;
  disputeReason: string | null;
  disputedAt: string | null;
  volunteer: {
    id: string;
    name: string | null;
    email: string;
    avatarUrl: string | null;
  };
  task: {
    id: string;
    title: string;
    estimatedHours: number;
    parentInitiative?: { title: string } | null;
  };
}

interface ReviewsQueueClientProps {
  currentUserId: string;
  initialPending: ReviewQueueItem[];
  initialDisputes: DisputeQueueItem[];
}

export function ReviewsQueueClient({
  currentUserId,
  initialPending,
  initialDisputes,
}: ReviewsQueueClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("pending");
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<ReviewQueueItem | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [selectedDispute, setSelectedDispute] =
    useState<DisputeQueueItem | null>(null);
  const [drawerTaskId, setDrawerTaskId] = useState<string | null>(null);

  const handleApprove = async (item: ReviewQueueItem) => {
    setApprovingId(item.id);
    setErrorMsg(null);
    const res =
      item.kind === "SUBMISSION"
        ? await approveSubmission({
            submissionId: item.id,
            approvedHours: item.hoursClaimed,
            reviewerFeedback: "تمت المراجعة والاعتماد من مركز الاعتمادات",
          })
        : await approveTask({
            taskId: item.taskId,
            approvedHours: item.hoursClaimed,
            reviewerFeedback: "تمت المراجعة والاعتماد من مركز الاعتمادات",
          });

    setApprovingId(null);
    if (!res.success) {
      setErrorMsg(res.error || "تعذر اعتماد التسليم.");
      return;
    }
    router.refresh();
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    if (!rejectReason.trim()) {
      setErrorMsg("يرجى كتابة ملاحظات الرفض أو التعديل المطلوب.");
      return;
    }

    setRejecting(true);
    setErrorMsg(null);

    const res =
      rejectTarget.kind === "SUBMISSION"
        ? await rejectSubmission({
            submissionId: rejectTarget.id,
            rejectionReason: rejectReason.trim(),
          })
        : await requestTaskChanges({
            taskId: rejectTarget.taskId,
            feedback: rejectReason.trim(),
          });

    setRejecting(false);

    if (!res.success) {
      setErrorMsg(res.error || "تعذر إرجاع المهمة للتعديل.");
      return;
    }

    setRejectTarget(null);
    setRejectReason("");
    router.refresh();
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A]">
            المراجعات والاعتماد
          </h1>
          <p className="text-xs sm:text-sm text-[#475569]">
            طابور موحّد لمراجعة المهام المسلمة، توثيق ساعات المتطوعين، وتسوية
            اعتراضات الساعات.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-3.5 py-1.5 text-xs font-bold text-[#0D9488] tabular-nums">
            <FileCheck className="h-3.5 w-3.5" />
            <span>{initialPending.length} بانتظار الاعتماد</span>
          </span>
          {initialDisputes.length > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3.5 py-1.5 text-xs font-bold text-amber-800 tabular-nums">
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>{initialDisputes.length} اعتراض مفتوح</span>
            </span>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="font-bold underline cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      )}

      {/* Unified Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="pending">
            <FileCheck className="h-4 w-4" />
            <span>بانتظار الاعتماد</span>
            <span className="rounded-full bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 text-[10px] font-bold text-[#475569] tabular-nums">
              {initialPending.length}
            </span>
          </TabsTrigger>
          <TabsTrigger value="disputes">
            <ShieldAlert className="h-4 w-4" />
            <span>اعتراضات الساعات</span>
            <span className="rounded-full bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 text-[10px] font-bold text-[#475569] tabular-nums">
              {initialDisputes.length}
            </span>
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: PENDING APPROVALS */}
        <TabsContent value="pending">
          {initialPending.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center space-y-2">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
              <h3 className="text-sm font-bold text-[#0F172A]">
                جميع التسليمات تمت مراجعتها
              </h3>
              <p className="text-xs text-[#475569]">
                لا توجد مهام في حالة المراجعة حالياً.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Cards (< md) */}
              <div className="md:hidden space-y-3">
                {initialPending.map((item) => (
                  <div
                    key={`${item.kind}-${item.id}`}
                    className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-[#0F172A] truncate">
                          {item.taskTitle}
                        </h3>
                        <p className="text-xs text-[#475569] mt-0.5">
                          {item.volunteerName} • {item.initiativeTitle}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488] font-bold text-xs shrink-0 tabular-nums">
                        {item.hoursClaimed} س
                      </span>
                    </div>

                    {item.notes && (
                      <p className="text-xs text-[#475569] bg-[#F8FAFC] rounded-xl p-3 border border-[#E2E8F0]">
                        {item.notes}
                      </p>
                    )}

                    {item.links.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {item.links.map((link, idx) => (
                          <a
                            key={idx}
                            href={link}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#F0FDFA] border border-[#CCFBF1] px-2.5 py-1 text-[11px] font-semibold text-[#0F766E]"
                          >
                            <ExternalLink className="h-3 w-3" />
                            <span>إثبات #{idx + 1}</span>
                          </a>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E2E8F0]">
                      <button
                        type="button"
                        onClick={() => {
                          setRejectTarget(item);
                          setRejectReason("");
                        }}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold cursor-pointer"
                      >
                        <ThumbsDown className="h-4 w-4" />
                        <span>طلب تعديل</span>
                      </button>

                      <button
                        type="button"
                        disabled={approvingId === item.id}
                        onClick={() => handleApprove(item)}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0D9488] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>
                          {approvingId === item.id
                            ? "جارٍ الاعتماد..."
                            : "اعتماد"}
                        </span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop / Tablet Table (md+) */}
              <div className="hidden md:block rounded-2xl border border-[#E2E8F0] bg-white shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-[#E2E8F0] text-start text-xs">
                    <thead className="bg-[#F8FAFC] text-[#475569] font-bold">
                      <tr>
                        <th className="px-4 py-3">المتطوع</th>
                        <th className="px-4 py-3">المهمة والملاحظات</th>
                        <th className="px-4 py-3 text-center">الساعات</th>
                        <th className="px-4 py-3 text-center">الإثباتات</th>
                        <th className="px-4 py-3 text-end">القرار</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {initialPending.map((item) => (
                        <tr
                          key={`${item.kind}-${item.id}`}
                          className="hover:bg-[#F8FAFC] transition-colors"
                        >
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <p className="font-bold text-[#0F172A]">
                              {item.volunteerName}
                            </p>
                            <p className="text-[11px] text-[#64748B]">
                              {item.volunteerEmail}
                            </p>
                          </td>

                          <td className="px-4 py-3.5 max-w-[300px]">
                            <button
                              type="button"
                              onClick={() => setDrawerTaskId(item.taskId)}
                              className="font-bold text-[#0F172A] hover:text-[#0D9488] text-start truncate block max-w-full cursor-pointer"
                            >
                              {item.taskTitle}
                            </button>
                            <p className="text-[11px] text-[#475569] truncate mt-0.5">
                              {item.notes || item.initiativeTitle}
                            </p>
                          </td>

                          <td className="px-4 py-3.5 text-center whitespace-nowrap">
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-2.5 py-0.5 font-bold text-[#0D9488] tabular-nums">
                              <Clock className="h-3 w-3" />
                              {item.hoursClaimed} س
                            </span>
                            <span className="block text-[10px] text-[#64748B] mt-0.5">
                              {formatArabicDate(item.submittedAt)}
                            </span>
                          </td>

                          <td className="px-4 py-3.5 text-center">
                            {item.links.length > 0 ? (
                              <div className="flex flex-wrap justify-center gap-1">
                                {item.links.map((link, idx) => (
                                  <a
                                    key={idx}
                                    href={link}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#0D9488] px-2 py-1 text-[11px] font-semibold text-[#0F766E]"
                                  >
                                    <ExternalLink className="h-3 w-3" />
                                    <span>رابط #{idx + 1}</span>
                                  </a>
                                ))}
                              </div>
                            ) : (
                              <span className="text-[#94A3B8]">—</span>
                            )}
                          </td>

                          <td className="px-4 py-3.5 text-end whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={approvingId === item.id}
                                onClick={() => handleApprove(item)}
                                className="px-3 py-1.5 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white font-bold text-xs disabled:opacity-50 cursor-pointer"
                              >
                                {approvingId === item.id
                                  ? "جارٍ الاعتماد..."
                                  : "اعتماد"}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setRejectTarget(item);
                                  setRejectReason("");
                                }}
                                className="px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs cursor-pointer"
                              >
                                تعديل
                              </button>
                            </div>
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

        {/* TAB 2: HOURS DISPUTES */}
        <TabsContent value="disputes">
          {initialDisputes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center space-y-2">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
              <h3 className="text-sm font-bold text-[#0F172A]">
                لا توجد اعتراضات ساعات مفتوحة
              </h3>
              <p className="text-xs text-[#475569]">
                جميع الاعتراضات تمت تسويتها بنجاح.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {initialDisputes.map((d) => (
                <div
                  key={d.id}
                  className="rounded-2xl border border-amber-200 bg-white p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-[#0F172A]">
                        {d.volunteer.name || d.volunteer.email}
                      </span>
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800">
                        اعتراض مفتوح
                      </span>
                      <span className="text-xs font-bold text-[#0D9488] tabular-nums">
                        المطالب به: {d.submittedHours} س (المقدر:{" "}
                        {d.task.estimatedHours} س)
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-[#0F172A]">
                      {d.task.title}
                    </h3>
                    <p className="text-xs text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3">
                      {d.disputeReason || "لم يُذكر سبب إضافي."}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSelectedDispute(d)}
                      className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                    >
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                      <span>تحكيم الاعتراض</span>
                    </button>
                    <Link
                      href={`/dashboard/tasks/${d.taskId}`}
                      prefetch={false}
                      className="min-h-[42px] inline-flex items-center px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#0F172A]"
                    >
                      المهمة
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Rejection / Request Changes Radix Dialog */}
      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => {
          if (!open) setRejectTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>إرجاع التسليم للتعديل</DialogTitle>
            <DialogDescription>
              {rejectTarget?.volunteerName} • {rejectTarget?.taskTitle}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmReject} className="space-y-4">
            <div>
              <label
                htmlFor="reject-reason-textarea"
                className="block text-xs font-semibold text-[#0F172A] mb-1.5"
              >
                ملاحظات التعديل المطلوبة *
              </label>
              <textarea
                id="reject-reason-textarea"
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="وضح التعديلات أو الإثباتات المطلوبة ليتمكن المتطوع من إعادة التسليم..."
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                required
              />
              <span className="text-[11px] text-[#64748B] mt-1 block">
                ستعود المهمة تلقائياً إلى حالة «قيد التنفيذ» وسيصل إشعار للمتطوع.
              </span>
            </div>

            <DialogFooter>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs font-semibold text-[#475569] hover:bg-slate-50 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={rejecting}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                {rejecting ? "جارٍ الإرسال..." : "تأكيد وإرجاع للتعديل"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dispute Mediation Modal */}
      {selectedDispute && (
        <DisputeResolutionModal
          isOpen={Boolean(selectedDispute)}
          onClose={() => setSelectedDispute(null)}
          submission={{
            id: selectedDispute.id,
            submittedHours: selectedDispute.submittedHours,
            disputeReason: selectedDispute.disputeReason,
            volunteer: selectedDispute.volunteer,
            task: {
              title: selectedDispute.task.title,
              estimatedHours: selectedDispute.task.estimatedHours,
            },
          }}
          reviewerId={currentUserId}
          onSuccess={() => {
            setSelectedDispute(null);
            router.refresh();
          }}
        />
      )}

      {/* Slide-Over Task Drawer */}
      <TaskDetailDrawer
        taskId={drawerTaskId}
        onClose={() => setDrawerTaskId(null)}
        currentUserId={currentUserId}
        isAdmin={true}
        onMutated={() => router.refresh()}
      />
    </div>
  );
}
