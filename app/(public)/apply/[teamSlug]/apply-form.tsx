"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  CheckCircle2,
  AlertCircle,
  Send,
  User,
  GraduationCap,
  Calendar,
  Briefcase,
  HelpCircle,
  Building2,
  Lock,
  ArrowRight,
} from "lucide-react";
import { submitTeamApplication } from "@/lib/actions/applications";

interface ApplyFormProps {
  team: {
    id: string;
    name: string;
    slug: string;
    logoUrl: string | null;
    description: string | null;
    isOpenForApplications: boolean;
    teamType: string;
  };
  questions: Array<{
    id: string;
    question: string;
    isRequired: boolean;
  }>;
}

export function ApplyForm({ team, questions }: ApplyFormProps) {
  const { data: session, status: authStatus } = useSession();

  const [name, setName] = useState(session?.user?.name || "");
  const [age, setAge] = useState<string>("");
  const [studyStage, setStudyStage] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [reason, setReason] = useState("");
  const [customAnswers, setCustomAnswers] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Update name if session loads later
  React.useEffect(() => {
    if (session?.user?.name && !name) {
      setName(session.user.name);
    }
  }, [session]);

  const handleCustomAnswerChange = (questionId: string, value: string) => {
    setCustomAnswers((prev) => ({
      ...prev,
      [questionId]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (!session?.user) {
      setError("يرجى تسجيل الدخول إلى حسابك في فولنثيوس قبل إرسال الطلب.");
      return;
    }

    if (!name.trim() || !age || !studyStage.trim() || !reason.trim()) {
      setError("يرجى تعبئة جميع الحقول الأساسية المطلوبة.");
      return;
    }

    // Check required custom questions
    for (const q of questions) {
      if (q.isRequired && !customAnswers[q.id]?.trim()) {
        setError(`يرجى الإجابة على السؤال المطلوب: "${q.question}"`);
        return;
      }
    }

    setLoading(true);
    try {
      const res = await submitTeamApplication({
        teamSlug: team.slug,
        name,
        age: parseInt(age, 10),
        studyStage,
        specialty,
        reason,
        customAnswers,
      });

      if (!res.success) {
        setError(res.error || "تعذر إرسال طلبك، يرجى المحاولة لاحقاً.");
      } else {
        setSuccessMessage(
          res.message || "تم إرسال طلب انضمامك بنجاح! سيتم إشعارك فور اعتماد الإدارة لطلبك."
        );
      }
    } catch (err: any) {
      setError(err.message || "حدث خطأ غير متوقع أثناء إرسال الطلب.");
    } finally {
      setLoading(false);
    }
  };

  if (!team.isOpenForApplications) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-12 text-center max-w-xl mx-auto shadow-sm">
        <div className="h-16 w-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4 border border-amber-200">
          <Lock className="h-8 w-8" />
        </div>
        <h2 className="text-xl font-bold text-brand-navy">باب الانضمام مغلق حالياً</h2>
        <p className="text-sm text-slate-500 mt-2 leading-relaxed">
          عذراً، فريق <strong className="text-brand-navy">{team.name}</strong> لا يستقبل طلبات انضمام جديدة في الوقت الحالي. يمكنك متابعة أنشطتهم أو تفقد الفرق والمبادرات المفتوحة الأخرى.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link
            href="/"
            className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all"
          >
            العودة للرئيسية
          </Link>
          <Link
            href="/dashboard/open-tasks"
            className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold transition-all"
          >
            استعراض المهام المفتوحة
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 shadow-sm max-w-2xl mx-auto">
      {/* Session Alert if unauthenticated */}
      {authStatus !== "loading" && !session?.user && (
        <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>يتطلب التقديم امتلاك حساب مسجل على منصة فولنثيوس لحفظ طلبك ومتابعته.</span>
          </div>
          <Link
            href={`/login?callbackUrl=/apply/${team.slug}`}
            className="px-3.5 py-1.5 rounded-xl bg-brand-navy text-white text-xs font-bold shrink-0 hover:bg-brand-navy-light transition-all"
          >
            تسجيل الدخول أولاً
          </Link>
        </div>
      )}

      {error && (
        <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2.5">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {successMessage ? (
        <div className="p-8 text-center space-y-4">
          <div className="h-16 w-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-200">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h3 className="text-xl font-bold text-emerald-800">تم استلام طلبك بنجاح!</h3>
          <p className="text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
            {successMessage}
          </p>
          <div className="pt-4">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold transition-all"
            >
              <span>الانتقال إلى لوحة التحكم</span>
              <ArrowRight className="h-4 w-4 text-brand-orange" />
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="border-b border-slate-100 pb-4 mb-4">
            <h3 className="text-base font-bold text-brand-navy flex items-center gap-2">
              <User className="h-4 w-4 text-brand-orange" />
              <span>البيانات الشخصية والأكاديمية للمتقدم</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              تساعد هذه البيانات مسؤولي الفريق في تقييم مدى ملاءمة مؤهلاتك لاحتياجات ومبادرات الفريق.
            </p>
          </div>

          {/* Name & Age */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                الاسم الكامل *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: أحمد عبد الله"
                className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                العمر (سنوات) *
              </label>
              <input
                type="number"
                required
                min={14}
                max={99}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="22"
                className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
              />
            </div>
          </div>

          {/* Study Stage & Specialty */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                المرحلة الدراسية / المؤهل *
              </label>
              <select
                required
                value={studyStage}
                onChange={(e) => setStudyStage(e.target.value)}
                className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all bg-white"
              >
                <option value="">اختر المرحلة الدراسية...</option>
                <option value="ثانوي">المرحلة الثانوية</option>
                <option value="دبلوم">دبلوم فني / متوسط</option>
                <option value="بكالوريوس">طالب بكالوريوس / جامعي</option>
                <option value="خريج جامعي">خريج جامعي</option>
                <option value="ماجستير">دراسات عليا - ماجستير</option>
                <option value="دكتوراه">دراسات عليا - دكتوراه</option>
                <option value="أخرى">أخرى</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                التخصص العلمي أو المهني (اختياري)
              </label>
              <input
                type="text"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                placeholder="مثال: هندسة حاسوب / تمريض / إدارة أعمال"
                className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
              />
            </div>
          </div>

          {/* Reason for Applying */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              ما هو دافعك للانضمام، وما هي القيمة أو المهارات التي ستقدمها؟ *
            </label>
            <textarea
              rows={4}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="وضح خبراتك السابقة، اهتماماتك، والوقت المتاح لديك للمساهمة..."
              className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
            />
          </div>

          {/* Custom Team Questions */}
          {questions.length > 0 && (
            <div className="pt-4 border-t border-slate-100 space-y-4">
              <div className="mb-2">
                <h3 className="text-base font-bold text-brand-navy flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-brand-orange" />
                  <span>أسئلة إضافية محددة من إدارة الفريق</span>
                </h3>
              </div>

              {questions.map((q) => (
                <div key={q.id}>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {q.question} {q.isRequired && <span className="text-red-500">*</span>}
                  </label>
                  <textarea
                    rows={2}
                    required={q.isRequired}
                    value={customAnswers[q.id] || ""}
                    onChange={(e) => handleCustomAnswerChange(q.id, e.target.value)}
                    placeholder="إجابتك..."
                    className="block w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange transition-all"
                  />
                </div>
              ))}
            </div>
          )}

          <div className="pt-3">
            <button
              type="submit"
              disabled={loading || !session?.user}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl font-bold text-sm text-white bg-brand-orange hover:bg-brand-orange-hover shadow-md shadow-brand-orange/20 transition-all disabled:opacity-50 hover:scale-[1.005] active:scale-95"
            >
              <Send className="h-4 w-4" />
              <span>{loading ? "جاري إرسال الطلب..." : "إرسال طلب الانضمام للفريق"}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
