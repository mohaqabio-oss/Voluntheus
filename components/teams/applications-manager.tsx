"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  UserPlus,
  CheckCircle2,
  XCircle,
  Clock,
  HelpCircle,
  Plus,
  Trash2,
  Copy,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  GraduationCap,
  Briefcase,
  ToggleLeft,
  ToggleRight,
  User,
  Sparkles,
  Search,
} from "lucide-react";
import {
  getTeamApplicationSettings,
  toggleTeamApplications,
  addTeamCustomQuestion,
  deleteTeamCustomQuestion,
  getTeamApplications,
  reviewTeamApplication,
} from "@/lib/actions/applications";

interface ApplicationsManagerProps {
  teamId: string;
  teamSlug?: string;
}

export function ApplicationsManager({ teamId, teamSlug }: ApplicationsManagerProps) {
  const [activeSubTab, setActiveSubTab] = useState<"review" | "settings">("review");
  const [isOpen, setIsOpen] = useState(false);
  const [questions, setQuestions] = useState<Array<{ id: string; question: string; isRequired: boolean }>>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<"ALL" | "PENDING" | "APPROVED" | "REJECTED">("PENDING");
  const [copiedLink, setCopiedLink] = useState(false);

  // New question form state
  const [newQuestionText, setNewQuestionText] = useState("");
  const [newQuestionRequired, setNewQuestionRequired] = useState(true);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [settingsRes, appsRes] = await Promise.all([
        getTeamApplicationSettings(teamId),
        getTeamApplications(teamId),
      ]);

      if (settingsRes.success && settingsRes.data) {
        setIsOpen(settingsRes.data.isOpen);
        setQuestions(settingsRes.data.questions);
      } else if (!settingsRes.success && settingsRes.error) {
        setError(settingsRes.error);
      }

      if (appsRes.success && appsRes.data) {
        setApplications(appsRes.data);
      } else if (!appsRes.success && appsRes.error) {
        setError(appsRes.error);
      }
    } catch (err: any) {
      console.error("[ApplicationsManager Error]", err);
      setError(err?.message || "فشل تحميل بيانات طلبات الانضمام.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (teamId) {
      loadData();
    }
  }, [teamId]);

  const handleToggle = async () => {
    const nextState = !isOpen;
    setIsOpen(nextState);
    try {
      const res = await toggleTeamApplications(teamId, nextState);
      if (res.success) {
        setSuccess(res.message || null);
        setTimeout(() => setSuccess(null), 3000);
      } else {
        setIsOpen(!nextState);
        setError(res.error || "تعذر تعديل الحالة.");
      }
    } catch {
      setIsOpen(!nextState);
      setError("حدث خطأ أثناء تعديل حالة استقبال الطلبات.");
    }
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestionText.trim()) return;
    try {
      const res = await addTeamCustomQuestion(teamId, newQuestionText, newQuestionRequired);
      if (res.success && res.data) {
        setQuestions((prev) => [...prev, res.data]);
        setNewQuestionText("");
        setSuccess("تمت إضافة السؤال بنجاح.");
        setTimeout(() => setSuccess(null), 3000);
      } else {
        setError(res.error || "تعذر إضافة السؤال.");
      }
    } catch {
      setError("حدث خطأ أثناء إضافة السؤال.");
    }
  };

  const handleDeleteQuestion = async (qId: string) => {
    try {
      const res = await deleteTeamCustomQuestion(teamId, qId);
      if (res.success) {
        setQuestions((prev) => prev.filter((q) => q.id !== qId));
      } else {
        setError(res.error || "تعذر حذف السؤال.");
      }
    } catch {
      setError("حدث خطأ أثناء حذف السؤال.");
    }
  };

  const handleReview = async (appId: string, status: "APPROVED" | "REJECTED") => {
    setActionLoadingId(appId);
    setError(null);
    try {
      const res = await reviewTeamApplication(appId, status);
      if (res.success) {
        setApplications((prev) =>
          prev.map((a) => (a.id === appId ? { ...a, status } : a))
        );
        setSuccess(res.message || null);
        setTimeout(() => setSuccess(null), 3500);
      } else {
        setError(res.error || "تعذر تحديث حالة الطلب.");
      }
    } catch {
      setError("حدث خطأ أثناء مراجعة الطلب.");
    } finally {
      setActionLoadingId(null);
    }
  };

  const copyPublicLink = () => {
    if (!teamSlug) return;
    const url = `${window.location.origin}/apply/${teamSlug}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const filteredApplications = applications.filter((app) => {
    if (filterStatus === "ALL") return true;
    return app.status === filterStatus;
  });

  const pendingCount = applications.filter((a) => a.status === "PENDING").length;

  return (
    <div className="space-y-6">
      {/* Top Banner & Control Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-bold text-lg text-slate-900 dark:text-white">
              نظام استقبال ومراجعة طلبات الانضمام
            </span>
            {pendingCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 text-xs font-bold">
                {pendingCount} طلب قيد المراجعة
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 max-w-xl">
            بديل متكامل لاستمارات Google Forms بدون أدوات خارجية؛ استقبل طلبات التطوع والبحث العلمي واقبل الأعضاء مباشرة في الهيكل التنظيمي للفريق.
          </p>
        </div>

        {/* Toggle & Share buttons */}
        <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
          {teamSlug && (
            <button
              type="button"
              onClick={copyPublicLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 text-slate-700 dark:text-slate-300 text-xs font-bold transition-all"
              title="نسخ رابط استمارة التقديم العامة"
            >
              <Copy className="h-3.5 w-3.5 text-brand-orange" />
              <span>{copiedLink ? "تم النسخ!" : "نسخ رابط التقديم"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleToggle}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              isOpen
                ? "bg-emerald-500 hover:bg-emerald-600 text-white shadow-sm shadow-emerald-500/20"
                : "bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            {isOpen ? (
              <>
                <ToggleRight className="h-5 w-5" />
                <span>باب الانضمام مفتوح</span>
              </>
            ) : (
              <>
                <ToggleLeft className="h-5 w-5" />
                <span>باب الانضمام مغلق</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Feedback Alerts */}
      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {/* Sub Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          type="button"
          onClick={() => setActiveSubTab("review")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeSubTab === "review"
              ? "bg-brand-navy text-white shadow-sm"
              : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          }`}
        >
          طلبات المتقدمين ({applications.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab("settings")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeSubTab === "settings"
              ? "bg-brand-navy text-white shadow-sm"
              : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          }`}
        >
          إعدادات الاستمارة والأسئلة ({questions.length})
        </button>
      </div>

      {/* TAB 1: APPLICATIONS REVIEW */}
      {activeSubTab === "review" && (
        <div className="space-y-4">
          {/* Status Filter pills */}
          <div className="flex items-center gap-2">
            {(["PENDING", "APPROVED", "REJECTED", "ALL"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  filterStatus === st
                    ? "bg-brand-orange text-white shadow-xs"
                    : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50"
                }`}
              >
                {st === "PENDING"
                  ? `قيد الانتظار (${applications.filter((a) => a.status === "PENDING").length})`
                  : st === "APPROVED"
                  ? `المقبولون (${applications.filter((a) => a.status === "APPROVED").length})`
                  : st === "REJECTED"
                  ? `المرفوضون (${applications.filter((a) => a.status === "REJECTED").length})`
                  : "الكل"}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-slate-400">جاري تحميل الطلبات...</div>
          ) : filteredApplications.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-12 text-center text-xs text-slate-400">
              لا توجد طلبات انضمام تطابق هذا التصنيف حالياً.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {filteredApplications.map((app) => (
                <div
                  key={app.id}
                  className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                    <div className="flex items-center gap-3">
                      {app.user?.avatarUrl ? (
                        <img
                          src={app.user.avatarUrl}
                          alt={app.name}
                          className="h-12 w-12 rounded-2xl object-cover ring-2 ring-slate-100"
                        />
                      ) : (
                        <div className="h-12 w-12 rounded-2xl bg-brand-navy text-white flex items-center justify-center font-bold text-sm">
                          {app.name.substring(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-slate-900 dark:text-white text-base">
                            {app.name}
                          </h4>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              app.status === "PENDING"
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : app.status === "APPROVED"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-red-50 text-red-700 border border-red-200"
                            }`}
                          >
                            {app.status === "PENDING"
                              ? "قيد المراجعة"
                              : app.status === "APPROVED"
                              ? "تم القبول"
                              : "مرفوض"}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                          <span>العمر: {app.age} سنة</span>
                          <span>•</span>
                          <span>المرحلة: {app.studyStage}</span>
                          {app.specialty && (
                            <>
                              <span>•</span>
                              <span>التخصص: {app.specialty}</span>
                            </>
                          )}
                          <span>•</span>
                          <span className="font-mono text-[11px]">
                            {new Date(app.createdAt).toLocaleDateString("ar-EG")}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Actions if pending */}
                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      {app.user?.portfolioSlug && (
                        <Link
                          href={`/p/${app.user.portfolioSlug}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-200"
                        >
                          <span>جواز التطوع</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      )}

                      {app.status === "PENDING" && (
                        <>
                          <button
                            type="button"
                            disabled={actionLoadingId === app.id}
                            onClick={() => handleReview(app.id, "APPROVED")}
                            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs disabled:opacity-50 transition-all"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>قبول العضو</span>
                          </button>
                          <button
                            type="button"
                            disabled={actionLoadingId === app.id}
                            onClick={() => handleReview(app.id, "REJECTED")}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold disabled:opacity-50 transition-all"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>رفض</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Reason */}
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold text-slate-400 block">
                      سبب الرغبة بالانضمام والمهارات المقدمة:
                    </span>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/40 p-3 rounded-2xl">
                      {app.reason}
                    </p>
                  </div>

                  {/* Custom Answers if any */}
                  {app.customAnswers && Object.keys(app.customAnswers).length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <span className="text-[11px] font-bold text-slate-400 block">
                        إجابات الأسئلة المخصصة:
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {Object.entries(app.customAnswers).map(([qId, ans]) => {
                          const questionObj = questions.find((q) => q.id === qId);
                          return (
                            <div
                              key={qId}
                              className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 text-xs space-y-0.5"
                            >
                              <span className="font-semibold text-slate-500 block text-[11px]">
                                {questionObj?.question || "سؤال مخصص"}
                              </span>
                              <span className="text-slate-800 dark:text-slate-200 font-medium">
                                {String(ans)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: QUESTIONS BUILDER & FORM SETTINGS */}
      {activeSubTab === "settings" && (
        <div className="space-y-6">
          {/* Add Question Card */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Plus className="h-4 w-4 text-brand-orange" />
              <span>إضافة سؤال مخصص لاستمارة الانضمام</span>
            </h3>
            <p className="text-xs text-slate-500">
              يمكنك تخصيص أسئلة موجهة للمتقدمين (مثل: المهارات البرمجية، الخبرات الإدارية، رابط الأعمال السابقة).
            </p>

            <form onSubmit={handleAddQuestion} className="space-y-4">
              <div>
                <input
                  type="text"
                  required
                  value={newQuestionText}
                  onChange={(e) => setNewQuestionText(e.target.value)}
                  placeholder="مثال: هل لديك تجارب سابقة في كتابة الأوراق العلمية أو تنسيق المبادرات؟"
                  className="block w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange transition-all"
                />
              </div>

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newQuestionRequired}
                    onChange={(e) => setNewQuestionRequired(e.target.checked)}
                    className="h-4 w-4 text-brand-orange rounded border-slate-300"
                  />
                  <span className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                    سؤال إلزامي (يجب الإجابة عليه لإرسال الطلب)
                  </span>
                </label>

                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold shadow-xs transition-all"
                >
                  <Plus className="h-3.5 w-3.5 text-brand-orange" />
                  <span>إضافة السؤال</span>
                </button>
              </div>
            </form>
          </div>

          {/* Current Questions List */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-brand-orange" />
              <span>الأسئلة الحالية المعتمدة ({questions.length})</span>
            </h3>

            {questions.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                لا توجد أسئلة مخصصة حالياً. ستعتمد الاستمارة على الحقول الأساسية فقط (الاسم، العمر، المرحلة، التخصص، والدافع).
              </div>
            ) : (
              <div className="space-y-2">
                {questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className="h-6 w-6 rounded-lg bg-slate-200 dark:bg-slate-700 flex items-center justify-center font-bold text-[11px] text-slate-700 dark:text-slate-200">
                        {idx + 1}
                      </span>
                      <div>
                        <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                          {q.question}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {q.isRequired ? "إلزامي" : "اختياري"}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteQuestion(q.id)}
                      className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 hover:text-red-700 transition-colors"
                      title="حذف السؤال"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
