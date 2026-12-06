"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  MessageSquareHeart,
  Send,
  CheckCircle2,
  AlertCircle,
  User,
  ShieldAlert,
  Sparkles,
  ArrowLeft,
  Lock,
} from "lucide-react";
import { submitPlatformFeedback } from "@/lib/actions/feedback";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";

export default function FeedbackPage() {
  const { data: session } = useSession();
  const [message, setMessage] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!message.trim()) {
      setError("يرجى كتابة نص الملاحظة أو المقترح.");
      return;
    }

    setLoading(true);
    try {
      const res = await submitPlatformFeedback({
        message,
        isAnonymous,
      });

      if (!res.success) {
        setError(res.error || "تعذر إرسال الملاحظات، يرجى المحاولة لاحقاً.");
      } else {
        setSuccess(res.message || "شكراً لمساهمتك! تم استلام مقترحك بنجاح.");
        setMessage("");
      }
    } catch (err: any) {
      setError(err.message || "حدث خطأ غير متوقع أثناء الإرسال.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900" dir="rtl">
      <PublicHeader />

      <main className="flex-1 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto space-y-8">
          {/* Header Banner */}
          <div className="text-center space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-100 text-orange-800 text-xs font-bold">
              <MessageSquareHeart className="h-3.5 w-3.5 text-brand-orange" />
              <span>صوت المجتمع والمستخدمين</span>
            </div>
            <h1 className="text-3xl font-black text-brand-navy tracking-tight">
              صندوق المقترحات والملاحظات
            </h1>
            <p className="text-sm text-slate-500 max-w-lg mx-auto leading-relaxed">
              نعمل باستمرار على تطوير تجربة فولنثيوس لخدمة المنظمات التطوعية والفرق العلمية في العالم العربي. شاركنا أفكارك، تقارير الأخطاء، أو أي ميزات تود رؤيتها.
            </p>
          </div>

          {/* Form Card */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 shadow-sm space-y-6">
            {error && (
              <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            {success ? (
              <div className="py-8 text-center space-y-4">
                <div className="h-16 w-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-200">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-bold text-emerald-800">شكراً لمشاركتك القيّمة!</h3>
                <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                  تم توجيه رسالتك وملاحظاتك مباشرة إلى إدارة المنصة لمراجعتها وتطبيق الأفكار الملهمة في التحديثات القادمة.
                </p>
                <div className="pt-4 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSuccess(null)}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all"
                  >
                    إرسال مقترح آخر
                  </button>
                  <Link
                    href="/"
                    className="px-4 py-2 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold transition-all"
                  >
                    العودة للرئيسية
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Message Input */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    اكتب رسالتك أو مقترحك بالتفصيل *
                  </label>
                  <textarea
                    rows={6}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="ما الذي أعجبك في المنصة؟ ما هي التحسينات التي تقترحها؟ هل واجهتك أي مشكلة أثناء استخدام أي من الميزات؟"
                    className="block w-full px-4 py-3 border border-slate-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all leading-relaxed"
                  />
                  <span className="text-[11px] text-slate-400 block mt-1">
                    يرجى تقديم تفاصيل واضحة لتمكين الفريق التقني والإداري من فهم فكرتك بدقة.
                  </span>
                </div>

                {/* Sender Identity Preview / Anonymous Toggle */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {isAnonymous ? (
                        <Lock className="h-4 w-4 text-slate-500" />
                      ) : (
                        <User className="h-4 w-4 text-brand-orange" />
                      )}
                      <span className="text-xs font-bold text-slate-800">
                        {isAnonymous ? "الهوية: مرسل مجهول (Anonymous)" : "بيانات المرسل المرفقة"}
                      </span>
                    </div>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isAnonymous}
                        onChange={(e) => setIsAnonymous(e.target.checked)}
                        className="h-4 w-4 text-brand-orange rounded border-slate-300 focus:ring-brand-orange"
                      />
                      <span className="text-xs font-semibold text-slate-700">
                        إرسال بهوية مجهولة
                      </span>
                    </label>
                  </div>

                  {!isAnonymous && (
                    <div className="text-xs text-slate-500 pt-1 border-t border-slate-200/60">
                      {session?.user ? (
                        <p>
                          سيتم إرفاق حسابك: <strong className="text-brand-navy">{session.user.name}</strong> ({session.user.email}) للتواصل معك في حال احتجنا لمزيد من التفاصيل.
                        </p>
                      ) : (
                        <p className="text-[11px] text-slate-500">
                          أنت غير مسجل الدخول حالياً؛ سيتم إرسال المقترح كزائر عام مالم تسجل دخولك أولاً.
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl font-bold text-sm text-white bg-brand-orange hover:bg-brand-orange-hover shadow-md shadow-brand-orange/20 transition-all disabled:opacity-50 hover:scale-[1.005] active:scale-95"
                >
                  <Send className="h-4 w-4" />
                  <span>{loading ? "جاري الإرسال..." : "إرسال المقترح للإدارة"}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
