"use client";

import React, { useState } from "react";
import { Handshake, X, FileText, Calendar, Building2, CheckCircle2 } from "lucide-react";
import { createCollaboration } from "@/lib/actions/collaborations";

interface RequestCollaborationModalProps {
  isOpen: boolean;
  onClose: () => void;
  receiverTeam: {
    id: string;
    name: string;
    logoUrl?: string | null;
  };
  senderTeams: {
    id: string;
    name: string;
  }[];
}

export function RequestCollaborationModal({
  isOpen,
  onClose,
  receiverTeam,
  senderTeams,
}: RequestCollaborationModalProps) {
  const [senderTeamId, setSenderTeamId] = useState(senderTeams[0]?.id || "");
  const [title, setTitle] = useState("");
  const [collaborationType, setCollaborationType] = useState<"DURATION" | "PROJECTS">("DURATION");
  const [metricValue, setMetricValue] = useState<number>(3);
  const [description, setDescription] = useState("");
  const [terms, setTerms] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!senderTeamId) {
      setError("يرجى تحديد الفريق الممثل.");
      return;
    }
    if (!title.trim()) {
      setError("يرجى كتابة عنوان التعاون.");
      return;
    }
    if (!description.trim()) {
      setError("يرجى كتابة وصف ونطاق التعاون.");
      return;
    }
    if (!terms.trim()) {
      setError("يرجى توضيح بنود وشروط التعاون.");
      return;
    }
    if (metricValue <= 0) {
      setError("يرجى إدخال قيمة صحيحة للمدة أو عدد المشاريع.");
      return;
    }

    setLoading(true);
    try {
      const res = await createCollaboration({
        senderTeamId,
        receiverTeamId: receiverTeam.id,
        title,
        description,
        terms,
        collaborationType,
        metricValue: Number(metricValue),
        notes,
      });

      if (res.success) {
        setSuccess(true);
        setTimeout(() => {
          setSuccess(false);
          onClose();
        }, 1500);
      } else {
        setError(res.error || "حدث خطأ أثناء إرسال طلب التعاون.");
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
        className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-8 space-y-6 text-start my-8"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20">
              <Handshake className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                طلب تعاون مؤسسي رسمي
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                تقديم مسودة شراكة إلى: {receiverTeam.name}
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
            <span>تم إرسال مسودة طلب التعاون بنجاح وإشعار إدارة الفريق.</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Sender Team selector if multiple */}
          {senderTeams.length > 1 && (
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                الجهة الممثلة للطلب
              </label>
              <select
                value={senderTeamId}
                onChange={(e) => setSenderTeamId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-orange-500"
              >
                {senderTeams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              عنوان اتفاقية التعاون
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: مذكرة تفاهم لتنظيم حملات الإغاثة الميدانية المشتركة"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-orange-500"
              required
            />
          </div>

          {/* Type and Metric */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                معيار ونطاق الاتفاقية
              </label>
              <select
                value={collaborationType}
                onChange={(e) => setCollaborationType(e.target.value as "DURATION" | "PROJECTS")}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-orange-500"
              >
                <option value="DURATION">مدة زمنية (عدد الأشهر)</option>
                <option value="PROJECTS">عدد مشاريع / مبادرات محددة</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {collaborationType === "DURATION" ? "المدة (بالأشهر)" : "عدد المشاريع المستهدفة"}
              </label>
              <input
                type="number"
                min="1"
                max="120"
                value={metricValue}
                onChange={(e) => setMetricValue(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-orange-500 font-mono"
                required
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              نطاق التعاون والأهداف المشتركة
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="وصف تفصيلي للأهداف المشتركة ومجالات التكامل بين الفريقين..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-3.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-orange-500 leading-relaxed"
              required
            />
          </div>

          {/* Terms */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              البنود والالتزامات المتبادلة
            </label>
            <textarea
              rows={4}
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
              placeholder="1. التزام الطرف الأول بتوفير المتطوعين المتخصصين.&#10;2. التزام الطرف الثاني بتوثيق الساعات والشهادات المعتمدة.&#10;3. مشاركة الموارد اللوجستية..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-3.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-orange-500 font-mono leading-relaxed"
              required
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              ملاحظات أو متطلبات تمهيدية (اختياري)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="أي تفاصيل تنسيقية أولية قبل بدء التفاوض..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-orange-500"
            />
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
              className="flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-orange-600/20 hover:bg-orange-500 transition-all disabled:opacity-50"
            >
              <Handshake className="h-4 w-4" />
              <span>{loading ? "جاري الإرسال..." : "إرسال مسودة التعاون"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
