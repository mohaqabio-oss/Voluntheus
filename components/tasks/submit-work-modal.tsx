"use client";

import React, { useEffect, useMemo, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  FolderOpen,
  Link as LinkIcon,
  ListChecks,
  Loader2,
  Plus,
  Send,
  Trash2,
  X,
} from "lucide-react";
import {
  getTaskSubmissionContext,
  submitTaskWork,
} from "@/lib/actions/tasks";
import {
  DELIVERABLE_CATEGORY_LABELS_AR,
  isGoogleDriveOrDocsUrl,
  MAX_DELIVERABLE_LINKS,
  type DeliverableCategory,
  type DeliverableLinkItem,
  type TaskChecklistItem,
} from "@/lib/task-deliverables";
import { cn } from "@/lib/utils";

interface SubmitWorkModalProps {
  isOpen: boolean;
  onClose: () => void;
  task: {
    id: string;
    title: string;
    estimatedHours: number;
    checklistItems?: TaskChecklistItem[];
  };
  teamDriveFolderUrl?: string | null;
  volunteerId: string;
  onSuccess?: () => void;
}

const DEFAULT_EMPTY_LINK = (): DeliverableLinkItem => ({
  label: "",
  url: "",
  category: "FINAL",
});

export function SubmitWorkModal({
  isOpen,
  onClose,
  task,
  teamDriveFolderUrl,
  volunteerId,
  onSuccess,
}: SubmitWorkModalProps) {
  const [structuredReport, setStructuredReport] = useState("");
  const [deliverableLinks, setDeliverableLinks] = useState<
    DeliverableLinkItem[]
  >([DEFAULT_EMPTY_LINK()]);
  const [checklistItems, setChecklistItems] = useState<TaskChecklistItem[]>(
    task.checklistItems ?? []
  );
  const [driveFolderUrl, setDriveFolderUrl] = useState<string | null>(
    teamDriveFolderUrl ?? null
  );
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [loadingContext, setLoadingContext] = useState(false);

  const [isHoursDisputed, setIsHoursDisputed] = useState(false);
  const [actualHoursSpent, setActualHoursSpent] = useState(
    task.estimatedHours.toString()
  );
  const [disputeReason, setDisputeReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setCheckedIds({});
    setActualHoursSpent(task.estimatedHours.toString());

    const needsFetch =
      task.checklistItems === undefined || teamDriveFolderUrl === undefined;
    if (!needsFetch) {
      setChecklistItems(task.checklistItems ?? []);
      setDriveFolderUrl(teamDriveFolderUrl ?? null);
      return;
    }

    let cancelled = false;
    setLoadingContext(true);
    getTaskSubmissionContext(task.id).then((res) => {
      if (cancelled) return;
      if (res.success && res.data) {
        setChecklistItems(res.data.checklistItems);
        setDriveFolderUrl(res.data.driveFolderUrl);
      }
      setLoadingContext(false);
    });
    return () => {
      cancelled = true;
    };
  }, [
    isOpen,
    task.id,
    task.estimatedHours,
    task.checklistItems,
    teamDriveFolderUrl,
  ]);

  const hasGoogleDriveOrDocsLink = useMemo(
    () => deliverableLinks.some((l) => isGoogleDriveOrDocsUrl(l.url)),
    [deliverableLinks]
  );

  const checkedCount = useMemo(
    () => checklistItems.filter((item) => Boolean(checkedIds[item.id])).length,
    [checklistItems, checkedIds]
  );

  const allChecklistConfirmed =
    checklistItems.length === 0 || checkedCount === checklistItems.length;

  const updateLinkRow = (
    idx: number,
    patch: Partial<DeliverableLinkItem>
  ) => {
    setDeliverableLinks((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, ...patch } : row))
    );
  };

  const addLinkRow = () => {
    if (deliverableLinks.length >= MAX_DELIVERABLE_LINKS) return;
    setDeliverableLinks((prev) => [...prev, DEFAULT_EMPTY_LINK()]);
  };

  const removeLinkRow = (idx: number) => {
    setDeliverableLinks((prev) => {
      if (prev.length <= 1) return [DEFAULT_EMPTY_LINK()];
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (checklistItems.length > 0 && !allChecklistConfirmed) {
      setError("يرجى تأكيد جميع بنود قائمة القبول قبل إرسال العمل.");
      return;
    }

    const nonEmptyRows = deliverableLinks.filter(
      (r) => r.url.trim() || r.label.trim()
    );

    for (let i = 0; i < nonEmptyRows.length; i++) {
      const row = nonEmptyRows[i];
      if (!row.label.trim() || row.label.trim().length < 2) {
        setError(`يرجى إدخال عنوان واضح للرابط رقم ${i + 1}.`);
        return;
      }
      try {
        const parsed = new URL(row.url.trim());
        if (parsed.protocol !== "https:") {
          setError(`يجب أن يبدأ الرابط رقم ${i + 1} بـ https:// فقط.`);
          return;
        }
      } catch {
        setError(`صيغة الرابط رقم ${i + 1} غير صحيحة.`);
        return;
      }
    }

    if (isHoursDisputed) {
      const parsedHours = parseFloat(actualHoursSpent);
      if (Number.isNaN(parsedHours) || parsedHours <= 0) {
        setError("يرجى إدخال الساعات الفعلية المستغرقة (أكبر من صفر).");
        return;
      }
      if (!disputeReason.trim()) {
        setError("يرجى كتابة سبب الاعتراض على الساعات المقدرة والتباين في الوقت.");
        return;
      }
    }

    const cleanedLinks: DeliverableLinkItem[] = nonEmptyRows.map((row) => ({
      label: row.label.trim(),
      url: row.url.trim(),
      category: row.category,
    }));

    setLoading(true);

    const res = await submitTaskWork({
      taskId: task.id,
      volunteerId,
      structuredReport: structuredReport.trim() || undefined,
      submissionText: structuredReport.trim() || undefined,
      deliverableLinks: cleanedLinks,
      submissionUrl: cleanedLinks[0]?.url,
      checklistConfirmed: allChecklistConfirmed,
      isHoursDisputed,
      actualHoursSpent: isHoursDisputed ? parseFloat(actualHoursSpent) : undefined,
      disputeReason: isHoursDisputed ? disputeReason.trim() : undefined,
    });

    setLoading(false);

    if (res.success) {
      onClose();
      if (onSuccess) onSuccess();
    } else {
      setError(res.error || "تعذر إرسال تسليم المهمة.");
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
            "inset-x-0 bottom-0 h-[92dvh] w-full rounded-t-3xl border-t",
            "sm:inset-auto sm:left-1/2 sm:top-1/2 sm:h-auto sm:max-h-[90vh] sm:w-[calc(100%-2rem)] sm:max-w-xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border"
          )}
        >
          {/* Mobile Bottom Sheet Grabber */}
          <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
            <span className="h-1.5 w-12 rounded-full bg-slate-300" />
          </div>

          {/* Sticky Header */}
          <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4 shrink-0">
            <div className="min-w-0">
              <DialogPrimitive.Title className="text-base font-bold text-[#0F172A]">
                تسليم المخرجات وإرسالها للمراجعة
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="text-xs text-[#475569] truncate mt-0.5">
                {task.title}
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close
              type="button"
              aria-label="إغلاق"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] cursor-pointer shrink-0"
            >
              <X className="h-5 w-5" />
            </DialogPrimitive.Close>
          </div>

          {/* Scrollable Body */}
          <form
            id="submit-work-form"
            onSubmit={handleSubmit}
            className="flex-1 overflow-y-auto px-5 py-4 space-y-5"
          >
            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            {/* Estimated Hours + Team Drive Folder Quick CTA */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-xs text-[#475569]">
                  الساعات التقديرية:
                </span>
                <span className="text-sm font-black text-[#0F172A] tabular-nums">
                  {task.estimatedHours} س
                </span>
              </div>

              {driveFolderUrl && (
                <a
                  href={driveFolderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#CCFBF1] bg-[#F0FDFA] hover:bg-[#0D9488] hover:text-white px-3.5 py-2 text-xs font-bold text-[#0D9488] transition-colors"
                >
                  <FolderOpen className="h-4 w-4 shrink-0" />
                  <span>فتح مجلد الفريق للرفع</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
              )}
            </div>

            {/* Multi-Link Deliverables (Up to 5 links) */}
            <div className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <LinkIcon className="h-4 w-4 text-[#0D9488]" />
                  <span className="text-xs font-bold text-[#0F172A]">
                    روابط المخرجات والملفات ({deliverableLinks.length}/
                    {MAX_DELIVERABLE_LINKS})
                  </span>
                </div>

                <button
                  type="button"
                  disabled={deliverableLinks.length >= MAX_DELIVERABLE_LINKS}
                  onClick={addLinkRow}
                  className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-[#CCFBF1] bg-white hover:border-[#0D9488] px-2.5 py-1 text-[11px] font-bold text-[#0D9488] disabled:opacity-45 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>إضافة رابط</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {deliverableLinks.map((row, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[#E2E8F0] bg-white p-3 space-y-2"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                      <input
                        type="text"
                        maxLength={120}
                        value={row.label}
                        onChange={(e) =>
                          updateLinkRow(idx, { label: e.target.value })
                        }
                        placeholder="عنوان المخرج (مثال: التصميم النهائي)"
                        className="sm:col-span-3 min-h-[38px] rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                      />
                      <select
                        aria-label="تصنيف الرابط"
                        value={row.category}
                        onChange={(e) =>
                          updateLinkRow(idx, {
                            category: e.target.value as DeliverableCategory,
                          })
                        }
                        className="sm:col-span-2 min-h-[38px] rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                      >
                        {(
                          Object.keys(
                            DELIVERABLE_CATEGORY_LABELS_AR
                          ) as DeliverableCategory[]
                        ).map((cat) => (
                          <option key={cat} value={cat}>
                            {DELIVERABLE_CATEGORY_LABELS_AR[cat]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="url"
                        dir="ltr"
                        value={row.url}
                        onChange={(e) =>
                          updateLinkRow(idx, { url: e.target.value })
                        }
                        placeholder="https://drive.google.com/... أو MEGA / GitHub / Figma"
                        className="flex-1 min-h-[38px] rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                      />
                      <button
                        type="button"
                        onClick={() => removeLinkRow(idx)}
                        aria-label="حذف الرابط"
                        className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {hasGoogleDriveOrDocsLink && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] font-semibold text-amber-900 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                  <span>
                    تأكد أن صلاحية الرابط: أي شخص لديه الرابط يمكنه العرض
                  </span>
                </div>
              )}
            </div>

            {/* Structured Completion Report */}
            <div>
              <label
                htmlFor="structured-report-input"
                className="block text-xs font-bold text-[#0F172A] mb-1.5"
              >
                تقرير الإنجاز التفصيلي
              </label>
              <textarea
                id="structured-report-input"
                value={structuredReport}
                onChange={(e) => setStructuredReport(e.target.value)}
                rows={4}
                placeholder="لخّص ما تم إنجازه، أبرز النتائج أو الملاحظات الفنية، وأي تفاصيل تساعد المراجع في الاعتماد..."
                className="w-full rounded-xl border border-[#E2E8F0] bg-white p-3 text-xs text-[#0F172A] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>

            {/* Acceptance Checklist Gate */}
            {loadingContext ? (
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 flex items-center gap-2 text-xs text-[#475569]">
                <Loader2 className="h-4 w-4 animate-spin text-[#0D9488]" />
                <span>جارٍ تحميل معايير القبول...</span>
              </div>
            ) : (
              checklistItems.length > 0 && (
                <div className="rounded-2xl border border-[#CCFBF1] bg-[#F0FDFA] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ListChecks className="h-4 w-4 text-[#0D9488]" />
                      <span className="text-xs font-bold text-[#0F172A]">
                        قائمة معايير القبول المطلوبة
                      </span>
                    </div>
                    <span className="rounded-full bg-white border border-[#CCFBF1] px-2.5 py-0.5 text-[11px] font-bold text-[#0D9488] tabular-nums">
                      {checkedCount} / {checklistItems.length}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {checklistItems.map((item) => {
                      const checked = Boolean(checkedIds[item.id]);
                      return (
                        <label
                          key={item.id}
                          className={cn(
                            "flex items-center gap-3 rounded-xl border p-3 text-xs font-medium cursor-pointer transition-colors min-h-[42px]",
                            checked
                              ? "border-[#0D9488] bg-white text-[#0F172A]"
                              : "border-[#E2E8F0] bg-white/80 text-[#475569]"
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setCheckedIds((prev) => ({
                                ...prev,
                                [item.id]: e.target.checked,
                              }))
                            }
                            className="h-4 w-4 rounded accent-[#0D9488] shrink-0 cursor-pointer"
                          />
                          <span className="flex-1">{item.label}</span>
                          {checked && (
                            <CheckCircle2 className="h-4 w-4 text-[#0D9488] shrink-0" />
                          )}
                        </label>
                      );
                    })}
                  </div>

                  {!allChecklistConfirmed && (
                    <p className="text-[11px] font-semibold text-[#0F766E]">
                      يرجى تأكيد جميع البنود أعلاه لتفعيل زر التسليم.
                    </p>
                  )}
                </div>
              )
            )}

            {/* Hours Dispute Accordion */}
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 space-y-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isHoursDisputed}
                  onChange={(e) => setIsHoursDisputed(e.target.checked)}
                  className="h-4 w-4 rounded border-amber-300 accent-[#0D9488] cursor-pointer"
                />
                <span className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  <span>طلب تعديل الساعات المقدرة (الاعتراض على الساعات)</span>
                </span>
              </label>

              {isHoursDisputed && (
                <div className="pt-2 border-t border-amber-200 space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold text-amber-900 mb-1">
                      الساعات الفعلية المستغرقة *
                    </label>
                    <div className="relative">
                      <Clock className="absolute start-3 top-2.5 h-4 w-4 text-amber-600" />
                      <input
                        type="number"
                        step="0.5"
                        min="0.5"
                        dir="ltr"
                        value={actualHoursSpent}
                        onChange={(e) => setActualHoursSpent(e.target.value)}
                        className="w-full min-h-[40px] rounded-xl border border-amber-300 ps-9 pe-3 py-1.5 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488] text-[#0F172A]"
                        required={isHoursDisputed}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-amber-900 mb-1">
                      سبب التباين والزيادة في الساعات *
                    </label>
                    <textarea
                      value={disputeReason}
                      onChange={(e) => setDisputeReason(e.target.value)}
                      rows={2}
                      placeholder="اشرح بالتفصيل سبب استغراق وقت إضافي..."
                      className="w-full rounded-xl border border-amber-300 bg-white p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#0D9488] text-[#0F172A] leading-relaxed"
                      required={isHoursDisputed}
                    />
                  </div>
                </div>
              )}
            </div>
          </form>

          {/* Sticky Footer */}
          <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5 flex items-center justify-end gap-2.5 shrink-0 sm:rounded-b-2xl">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs font-semibold text-[#475569] hover:bg-slate-50 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              form="submit-work-form"
              disabled={loading || loadingContext || !allChecklistConfirmed}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-bold shadow-xs disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              <Send className="h-4 w-4" />
              <span>
                {loading ? "جارٍ الإرسال للمراجعة..." : "إرسال العمل للمراجعة"}
              </span>
            </button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
