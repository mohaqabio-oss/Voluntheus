"use client";

import React, { useState } from "react";
import { Lightbulb, X, Send, Phone, CheckCircle2, FileText } from "lucide-react";
import { createProposal } from "@/lib/actions/proposals";

interface SubmitProposalModalProps {
  isOpen: boolean;
  onClose: () => void;
  receiverTeam: {
    id: string;
    name: string;
  };
}

export function SubmitProposalModal({
  isOpen,
  onClose,
  receiverTeam,
}: SubmitProposalModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [externalContact, setExternalContact] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("يرجى كتابة عنوان المقترح أو المبادرة.");
      return;
    }
    if (!description.trim()) {
      setError("يرجى شرح تفاصيل المقترح والمخرجات المتوقعة.");
      return;
    }
    if (!externalContact.trim()) {
      setError("يرجى إدخال وسيلة تواصل خارجية (رقم واتساب أو معرف تيليجرام).");
      return;
    }

    setLoading(true);
    try {
      const res = await createProposal({
        receiverTeamId: receiverTeam.id,
        title,
        description,
        externalContact,
      });

      if (res.success) {
        setSuccess(true);
        setTimeout(() => {
          setSuccess(false);
          onClose();
        }, 1500);
      } else {
        setError(res.error || "حدث خطأ أثناء إرسال المقترح.");
      }
    } catch (err: any) {
      setError(err.message || "فشل الاتصال بالخادم.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto">
      <div
        dir="rtl"
        className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-8 space-y-6 text-start my-8"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
              <Lightbulb className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                تقديم مقترح أو مبادرة لفريق العمل
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                إرسال فكرة أو عرض مساهمة متخصصة إلى: {receiverTeam.name}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Alerts */}
        {error && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-xs font-semibold text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>تم تسليم المقترح بنجاح إلى إدارة الفريق، وسيتم التواصل معك مباشرة.</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Title */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              عنوان المقترح أو الفكرة
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: مقترح إطلاق ورشة تدريبية في التحليل الإحصائي للمشاريع الميدانية"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              تفاصيل الفكرة وآلية التنفيذ
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="اشرح الفكرة، ما الذي يمكنك تقديمه، والنتائج أو القيمة المضافة المتوقعة للفريق..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-3.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-amber-500 leading-relaxed"
              required
            />
          </div>

          {/* External Contact */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              وسيلة التواصل المباشر (إلزامي للتنسيق الخارجي)
            </label>
            <div className="relative">
              <input
                type="text"
                value={externalContact}
                onChange={(e) => setExternalContact(e.target.value)}
                placeholder="مثال: واتساب: +966500000000 أو تيليجرام: @username"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-mono"
                required
              />
              <Phone className="absolute start-3 top-3 h-4 w-4 text-slate-400 pointer-events-none" />
            </div>
            <p className="mt-1 text-[11px] text-slate-400 leading-tight">
              سيستخدم فريق الإدارة هذه الوسيلة للتواصل معك مباشرة ومناقشة تفاصيل التنفيذ.
            </p>
          </div>

          {/* Footer CTA */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-amber-600/20 hover:bg-amber-500 transition-all disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span>{loading ? "جاري الإرسال..." : "إرسال المقترح"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
