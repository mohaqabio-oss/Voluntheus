"use client";

import React, { useState } from "react";
import { X, Send, Link as LinkIcon, Clock, AlertTriangle, AlertCircle, FileText, CheckCircle2 } from "lucide-react";
import { submitTaskWork } from "@/lib/actions/tasks";

interface SubmitWorkModalProps {
  isOpen: boolean;
  onClose: () => void;
  task: {
    id: string;
    title: string;
    estimatedHours: number;
  };
  volunteerId: string;
  onSuccess?: () => void;
}

export function SubmitWorkModal({
  isOpen,
  onClose,
  task,
  volunteerId,
  onSuccess,
}: SubmitWorkModalProps) {
  const [submissionText, setSubmissionText] = useState("");
  const [submissionUrl, setSubmissionUrl] = useState("");
  const [isHoursDisputed, setIsHoursDisputed] = useState(false);
  const [actualHoursSpent, setActualHoursSpent] = useState(task.estimatedHours.toString());
  const [disputeReason, setDisputeReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isHoursDisputed) {
      const parsedHours = parseFloat(actualHoursSpent);
      if (isNaN(parsedHours) || parsedHours <= 0) {
        setError("يرجى إدخال الساعات الفعلية المستغرقة (أكبر من صفر).");
        return;
      }
      if (!disputeReason.trim()) {
        setError("يرجى كتابة سبب الاعتراض على الساعات المقدرة والتباين في الوقت.");
        return;
      }
    }

    setLoading(true);
    setError(null);

    const res = await submitTaskWork({
      taskId: task.id,
      volunteerId,
      submissionText: submissionText.trim() || undefined,
      submissionUrl: submissionUrl.trim() || undefined,
      isHoursDisputed,
      actualHoursSpent: isHoursDisputed ? parseFloat(actualHoursSpent) : undefined,
      disputeReason: isHoursDisputed ? disputeReason.trim() : undefined,
    });

    setLoading(false);

    if (res.success) {
      onClose();
      if (onSuccess) onSuccess();
    } else {
      setError(res.error || "فشل إرسال تسليم المهمة");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150" dir="rtl">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 text-brand-dark max-h-[90vh] overflow-y-auto text-start">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
          <div>
            <h3 className="text-lg font-bold text-brand-navy">تسليم المهمة وإرسالها للمراجعة</h3>
            <p className="text-xs text-brand-muted truncate max-w-xs">{task.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Estimated Task Hours Overview */}
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between">
            <span className="text-xs text-brand-muted">الساعات التقديرية المعتمدة للمهمة:</span>
            <span className="text-sm font-bold text-brand-navy font-mono">
              {task.estimatedHours} س
            </span>
          </div>

          {/* Text/Notes (Optional) */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
              ملاحظات وتفاصيل الإنجاز (Text / Notes) - اختياري
            </label>
            <textarea
              value={submissionText}
              onChange={(e) => setSubmissionText(e.target.value)}
              rows={3}
              placeholder="اكتب نبذة عن المخرجات التي أنجزتها، الخطوات المنفذة، أو أية ملاحظات للمشرف..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange leading-relaxed"
            />
          </div>

          {/* Cloud Link (Optional, input type URL) */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1 flex items-center gap-1.5">
              <LinkIcon className="h-3.5 w-3.5 text-slate-400" />
              <span>رابط سحابي للعمل (Cloud Link) - اختياري</span>
            </label>
            <input
              type="url"
              value={submissionUrl}
              onChange={(e) => setSubmissionUrl(e.target.value)}
              placeholder="https://drive.google.com/... أو Mega أو Figma أو Github"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-orange"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              يمكنك تضمين رابط مجلد Google Drive، Mega، Figma أو غيرها لملفات الإثبات والمخرجات.
            </p>
          </div>

          {/* Hours Dispute Section */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 space-y-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isHoursDisputed}
                onChange={(e) => setIsHoursDisputed(e.target.checked)}
                className="h-4 w-4 rounded border-amber-300 text-brand-orange focus:ring-brand-orange cursor-pointer"
              />
              <span className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <span>الاعتراض على الساعات المقدرة (Dispute Estimated Hours)</span>
              </span>
            </label>

            {isHoursDisputed && (
              <div className="pt-2 border-t border-amber-200 space-y-3 animate-in fade-in duration-150">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900 mb-1">
                    الساعات الفعلية المستغرقة (Actual Hours Spent) *
                  </label>
                  <div className="relative">
                    <Clock className="absolute start-3 top-2.5 h-4 w-4 text-amber-500" />
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      value={actualHoursSpent}
                      onChange={(e) => setActualHoursSpent(e.target.value)}
                      className="w-full rounded-lg border border-amber-300 ps-9 pe-3 py-1.5 text-sm bg-white font-mono focus:outline-none focus:ring-2 focus:ring-brand-orange text-brand-dark"
                      required={isHoursDisputed}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900 mb-1">
                    سبب التباين والزيادة (Reason for variation) *
                  </label>
                  <textarea
                    value={disputeReason}
                    onChange={(e) => setDisputeReason(e.target.value)}
                    rows={2}
                    placeholder="اشرح بالتفصيل سبب استغراق وقت إضافي (عقبات غير متوقعة، توسع في نطاق المهمة، مشاكل تقنية أو لوجستية)..."
                    className="w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange text-brand-dark leading-relaxed"
                    required={isHoursDisputed}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-brand-orange text-white text-sm font-semibold hover:bg-brand-orange-hover transition-colors shadow-sm flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-4 w-4" />
              <span>{loading ? "جاري الإرسال للمراجعة..." : "إرسال العمل للمراجعة (Submit)"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
