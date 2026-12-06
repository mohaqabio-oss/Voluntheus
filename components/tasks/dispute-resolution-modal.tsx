"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  AlertCircle,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { resolveDispute } from "@/lib/actions/tasks";

interface DisputeResolutionModalProps {
  isOpen: boolean;
  onClose: () => void;
  submission: {
    id: string;
    submittedHours: number;
    disputeReason: string | null;
    volunteer: { name: string | null; email: string };
    task: { title: string; estimatedHours: number };
  };
  reviewerId?: string;
  onSuccess?: () => void;
}

export function DisputeResolutionModal({
  isOpen,
  onClose,
  submission,
  reviewerId,
  onSuccess,
}: DisputeResolutionModalProps) {
  const [approvedHours, setApprovedHours] = useState(
    submission.submittedHours.toString()
  );
  const [resolutionNotes, setResolutionNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleResolve = async (
    resolution: "RESOLVED_APPROVED" | "RESOLVED_REJECTED"
  ) => {
    if (!resolutionNotes.trim()) {
      setError("يرجى كتابة ملاحظات قرار التسوية لتوضيح أسباب القرار للمتطوع.");
      return;
    }

    setLoading(true);
    setError(null);

    const res = await resolveDispute({
      submissionId: submission.id,
      resolution,
      approvedHours:
        resolution === "RESOLVED_APPROVED" ? parseFloat(approvedHours) || 0 : 0,
      resolutionNotes: resolutionNotes.trim(),
      reviewerId,
    });

    setLoading(false);

    if (res.success) {
      onClose();
      if (onSuccess) onSuccess();
    } else {
      setError(res.error || "تعذر إتمام تسوية الاعتراض، يرجى المحاولة مجدداً.");
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#0F172A]">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
            <span>تسوية اعتراض الساعات</span>
          </DialogTitle>
          <DialogDescription className="truncate">
            {submission.task.title}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-4">
          {/* Dispute Context */}
          <div className="bg-amber-50/70 rounded-xl p-4 border border-amber-200 text-xs space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-amber-950">
                المتطوع:{" "}
                {submission.volunteer.name || submission.volunteer.email}
              </span>
              <span className="text-amber-800 font-semibold tabular-nums">
                المقدر أصلاً: {submission.task.estimatedHours} س
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-amber-200/70">
              <span className="text-[#475569]">الساعات المطالب بها:</span>
              <span className="font-bold text-[#0D9488] text-sm tabular-nums">
                {submission.submittedHours} ساعة
              </span>
            </div>
            <div className="pt-1">
              <span className="font-semibold text-amber-950 block mb-1">
                سبب اعتراض المتطوع:
              </span>
              <p className="text-[#0F172A] bg-white/80 rounded-lg border border-amber-200/60 p-2.5 leading-relaxed">
                {submission.disputeReason || "لم يُذكر تفصيل إضافي."}
              </p>
            </div>
          </div>

          {/* Approved Hours Input */}
          <div>
            <label
              htmlFor="dispute-approved-hours"
              className="block text-xs font-semibold text-[#0F172A] mb-1.5"
            >
              الساعات النهائية المعتمدة (في حال القبول)
            </label>
            <div className="relative">
              <Clock className="absolute start-3 top-3 h-4 w-4 text-[#64748B]" />
              <input
                id="dispute-approved-hours"
                type="number"
                step="0.5"
                min="0"
                max="500"
                value={approvedHours}
                onChange={(e) => setApprovedHours(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] ps-9 pe-3 py-2 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>
          </div>

          {/* Resolution Notes */}
          <div>
            <label
              htmlFor="dispute-resolution-notes"
              className="block text-xs font-semibold text-[#0F172A] mb-1.5"
            >
              ملاحظات قرار التحكيم والتسوية *
            </label>
            <textarea
              id="dispute-resolution-notes"
              rows={3}
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              placeholder="اكتب توضيحاً رسمياً حول قرار اعتماد أو رفض الساعات الإضافية..."
              className="w-full rounded-xl border border-[#E2E8F0] p-3 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              required
            />
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={() => handleResolve("RESOLVED_REJECTED")}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
            >
              <XCircle className="h-4 w-4" />
              <span>رفض الاعتراض وإعادة للمراجعة</span>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => handleResolve("RESOLVED_APPROVED")}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-bold transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {loading
                  ? "جارٍ التنفيذ..."
                  : `اعتماد وتوثيق (${approvedHours || 0} س)`}
              </span>
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
