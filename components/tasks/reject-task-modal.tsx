"use client";

import React, { useState } from "react";
import { X, AlertCircle, XCircle } from "lucide-react";
import { rejectTask } from "@/lib/actions/tasks";

interface RejectTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  taskId: string;
  taskTitle: string;
  userId?: string;
  onSuccess?: () => void;
}

export function RejectTaskModal({
  isOpen,
  onClose,
  taskId,
  taskTitle,
  userId,
  onSuccess,
}: RejectTaskModalProps) {
  const [rejectionReason, setRejectionReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectionReason.trim()) {
      setError("يرجى كتابة سبب الاعتذار عن استلام المهمة.");
      return;
    }

    setLoading(true);
    setError(null);

    const res = await rejectTask(taskId, rejectionReason.trim(), userId);

    setLoading(false);

    if (res.success) {
      onClose();
      if (onSuccess) onSuccess();
    } else {
      setError(res.error || "فشل رفض المهمة");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150" dir="rtl">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 text-brand-dark text-start">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
          <div className="flex items-center gap-2 text-rose-600">
            <XCircle className="h-5 w-5" />
            <h3 className="text-lg font-bold text-brand-navy">الاعتذار عن استلام المهمة</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="text-xs text-brand-muted mb-4">
          المهمة: <span className="font-semibold text-slate-800">{taskTitle}</span>
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
              سبب الاعتذار أو عدم التفرغ *
            </label>
            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              rows={3}
              placeholder="مثال: تعارض مع الاختبارات الأكاديمية، عدم توفر الأدوات المطلوبة، أو التواجد خارج الخدمة..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 leading-relaxed"
              required
            />
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              تراجع
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
            >
              {loading ? "جاري الإرسال..." : "تأكيد الاعتذار (Reject Task)"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
