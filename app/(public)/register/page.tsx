"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import {
  HeartHandshake,
  GraduationCap,
  User,
  Building2,
  Lock,
  Mail,
  Globe,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Briefcase,
  ArrowLeft,
  ShieldCheck,
  BookOpen,
} from "lucide-react";
import { registerVolunteer, registerTeam } from "@/lib/actions/auth";
import { updateUserAvatar } from "@/lib/actions/users";
import { updateTeamSettings } from "@/lib/actions/teams";
import { uploadMediaFile } from "@/lib/upload-client";
import { GoogleSignInButton } from "@/components/auth/google-signin-button";

type RegistrationChoice = "volunteer_team" | "academic_team" | "individual";

const ARABIC_TO_LATIN: Record<string, string> = {
  ا: "a", أ: "a", إ: "i", آ: "a", ى: "a", ء: "", ئ: "y", ؤ: "w",
  ب: "b", ت: "t", ة: "a", ث: "th", ج: "j", ح: "h", خ: "kh",
  د: "d", ذ: "dh", ر: "r", ز: "z", س: "s", ش: "sh", ص: "s",
  ض: "d", ط: "t", ظ: "z", ع: "a", غ: "gh", ف: "f", ق: "q",
  ك: "k", ل: "l", م: "m", ن: "n", ه: "h", و: "w", ي: "y",
};

function generateArabicSafeSlug(rawName: string, fallbackSuffix: string): string {
  const transliterated = rawName
    .toLowerCase()
    .trim()
    .split("")
    .map((ch) => (ch in ARABIC_TO_LATIN ? ARABIC_TO_LATIN[ch] : ch))
    .join("");
  const cleaned = transliterated
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return cleaned.length >= 3 ? cleaned : `team-${fallbackSuffix}`;
}

export default function RegisterPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [choice, setChoice] = useState<RegistrationChoice>("volunteer_team");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const slugFallbackRef = useRef<string>(
    Math.random().toString(36).slice(2, 8).padEnd(6, "0")
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  // Individual contributor state
  const [vName, setVName] = useState("");
  const [vEmail, setVEmail] = useState("");
  const [vPassword, setVPassword] = useState("");
  const [vHeadline, setVHeadline] = useState("");
  const [vSkills, setVSkills] = useState("");
  const [vIsPublic, setVIsPublic] = useState(true);
  const [vAvatarPreview, setVAvatarPreview] = useState<string>("");
  const [vAvatarFile, setVAvatarFile] = useState<File | null>(null);

  // Team form state (Shared between Volunteer Team & Academic Team)
  const [tTeamName, setTTeamName] = useState("");
  const [tTeamSlug, setTTeamSlug] = useState("");
  const [tLeaderName, setTLeaderName] = useState("");
  const [tEmail, setTEmail] = useState("");
  const [tPassword, setTPassword] = useState("");
  const [tDescription, setTDescription] = useState("");
  const [tWebsite, setTWebsite] = useState("");
  const [tLogoPreview, setTLogoPreview] = useState<string>("");
  const [tLogoFile, setTLogoFile] = useState<File | null>(null);
  const [tAdvisorEmail, setTAdvisorEmail] = useState("");

  const handleImageSelect = (
    e: React.ChangeEvent<HTMLInputElement>,
    setFile: (file: File | null) => void,
    setPreview: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError("الملف المحدد ليس صورة صالحة.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("حجم الصورة يتجاوز الحد الأقصى المسموح (2 ميجابايت).");
      return;
    }
    setFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleTeamNameChange = (name: string) => {
    setTTeamName(name);
    if (!name.trim()) {
      setTTeamSlug("");
      return;
    }
    setTTeamSlug(generateArabicSafeSlug(name, slugFallbackRef.current));
  };

  const handleIndividualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!vName.trim() || !vEmail.trim() || !vPassword) {
      setError("يرجى ملء الاسم الكامل، البريد الإلكتروني، وكلمة المرور.");
      return;
    }

    if (vPassword.length < 6) {
      setError("يجب ألا تقل كلمة المرور عن 6 خانات.");
      return;
    }

    setLoading(true);
    let registrationSucceeded = false;
    try {
      const skillsArray = vSkills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const targetEmail = vEmail.trim().toLowerCase();
      const targetPassword = vPassword;

      const res = await registerVolunteer({
        name: vName.trim(),
        email: targetEmail,
        password: targetPassword,
        headline: vHeadline || "مساهم ومتطوع مستقل",
        skills: skillsArray,
        isPortfolioPublic: vIsPublic,
      });

      if (!res.success) {
        setError(res.error || "تعذر إنشاء الحساب، يرجى المحاولة مرة أخرى.");
        setLoading(false);
        return;
      }

      registrationSucceeded = true;
      setSuccess("تم إنشاء حسابك بنجاح! جاري تسجيل الدخول...");

      try {
        const signInRes = await signIn("credentials", {
          redirect: false,
          email: targetEmail,
          password: targetPassword,
        });

        if (signInRes?.ok && vAvatarFile && res.data?.id) {
          try {
            const uploadedUrl = await uploadMediaFile(vAvatarFile, "avatars");
            await updateUserAvatar(res.data.id, uploadedUrl);
          } catch (uploadErr) {
            console.warn("Post-signup avatar upload skipped:", uploadErr);
          }
        }

        // Strictly redirect volunteer to the Homepage with welcome onboarding query
        window.location.href = "/?welcome=true";
        return;
      } catch (authErr) {
        console.warn("Auto sign-in caught exception, redirecting to homepage:", authErr);
        window.location.href = "/?welcome=true";
        return;
      }
    } catch (err: any) {
      if (registrationSucceeded) {
        window.location.href = "/?welcome=true";
        return;
      }
      setError(err.message || "حدث خطأ غير متوقع أثناء التسجيل.");
      setLoading(false);
    }
  };

  const handleTeamSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!tTeamName.trim() || !tLeaderName.trim() || !tEmail.trim() || !tPassword) {
      setError("يرجى ملء جميع الحقول الإلزامية.");
      return;
    }

    if (tPassword.length < 6) {
      setError("يجب ألا تقل كلمة المرور عن 6 خانات.");
      return;
    }

    setLoading(true);
    let registrationSucceeded = false;
    try {
      const teamType = choice === "academic_team" ? "ACADEMIC" : "VOLUNTEER";
      const targetEmail = tEmail.trim().toLowerCase();
      const targetPassword = tPassword;

      const safeSlug = generateArabicSafeSlug(
        tTeamSlug.trim() || tTeamName.trim(),
        slugFallbackRef.current
      );

      const res = await registerTeam({
        teamName: tTeamName.trim(),
        teamSlug: safeSlug,
        leaderName: tLeaderName.trim(),
        email: targetEmail,
        password: targetPassword,
        description: tDescription,
        website: tWebsite,
        teamType,
        advisorEmail: choice === "academic_team" ? tAdvisorEmail : undefined,
      });

      if (!res.success) {
        setError(res.error || "تعذر إنشاء مساحة الفريق، يرجى التحقق من المدخلات.");
        setLoading(false);
        return;
      }

      registrationSucceeded = true;
      setSuccess("تم تسجيل الفريق بنجاح! جاري تسجيل الدخول...");

      try {
        const signInRes = await signIn("credentials", {
          redirect: false,
          email: targetEmail,
          password: targetPassword,
        });

        if (signInRes?.ok) {
          if (tLogoFile && res.data?.teamId) {
            try {
              const uploadedUrl = await uploadMediaFile(tLogoFile, "logos");
              await updateTeamSettings(res.data.teamId, { logoUrl: uploadedUrl });
            } catch (uploadErr) {
              console.warn("Post-signup team logo upload skipped:", uploadErr);
            }
          }
          window.location.href = "/dashboard";
          return;
        } else {
          window.location.href = "/login?registered=true";
          return;
        }
      } catch (authErr) {
        console.warn("Auto sign-in caught exception, redirecting to login:", authErr);
        window.location.href = "/login?registered=true";
        return;
      }
    } catch (err: any) {
      if (registrationSucceeded) {
        window.location.href = "/login?registered=true";
        return;
      }
      setError(err.message || "حدث خطأ غير متوقع أثناء التسجيل.");
      setLoading(false);
    }
  };

  if (!mounted) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8" dir="rtl">
      {/* Header */}
      <div className="max-w-2xl mx-auto text-center mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-100 text-orange-800 text-xs font-bold mb-3">
          <Sparkles className="h-3.5 w-3.5 text-brand-orange" />
          <span>انضم إلى مجتمع فولنثيوس الذكي</span>
        </div>
        <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">
          إنشاء حساب جديد
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          حدد نوع الحساب المناسب لنشاطك لبدء إدارة وتوثيق جهودك بكفاءة عالية
        </p>
      </div>

      {/* 3 Distinct Choices Selector */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 max-w-2xl mx-auto mb-8">
        {/* Choice 1: Volunteer Team */}
        <button
          type="button"
          onClick={() => {
            setChoice("volunteer_team");
            setError(null);
          }}
          className={`flex flex-col items-center text-center p-4 rounded-2xl border-2 transition-all ${
            choice === "volunteer_team"
              ? "bg-white border-brand-orange shadow-md text-brand-navy ring-1 ring-brand-orange/20"
              : "bg-white/70 border-slate-200 hover:border-slate-300 text-slate-600"
          }`}
        >
          <div
            className={`h-10 w-10 rounded-xl flex items-center justify-center mb-2 transition-colors ${
              choice === "volunteer_team"
                ? "bg-orange-50 text-brand-orange"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            <HeartHandshake className="h-5 w-5" />
          </div>
          <span className="font-bold text-sm">مؤسسة / فريق تطوعي</span>
          <span className="text-[11px] text-slate-400 mt-1 leading-snug">
            إدارة المبادرات، المتطوعين، وتوزيع المهام الميدانية
          </span>
        </button>

        {/* Choice 2: Academic / Research Team */}
        <button
          type="button"
          onClick={() => {
            setChoice("academic_team");
            setError(null);
          }}
          className={`flex flex-col items-center text-center p-4 rounded-2xl border-2 transition-all ${
            choice === "academic_team"
              ? "bg-white border-brand-orange shadow-md text-brand-navy ring-1 ring-brand-orange/20"
              : "bg-white/70 border-slate-200 hover:border-slate-300 text-slate-600"
          }`}
        >
          <div
            className={`h-10 w-10 rounded-xl flex items-center justify-center mb-2 transition-colors ${
              choice === "academic_team"
                ? "bg-orange-50 text-brand-orange"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="font-bold text-sm">فريق علمي / بحثي</span>
          <span className="text-[11px] text-slate-400 mt-1 leading-snug">
            إدارة الأبحاث، الطلاب، وتوثيق إشراف الأساتذة الأكاديميين
          </span>
        </button>

        {/* Choice 3: Individual Contributor */}
        <button
          type="button"
          onClick={() => {
            setChoice("individual");
            setError(null);
          }}
          className={`flex flex-col items-center text-center p-4 rounded-2xl border-2 transition-all ${
            choice === "individual"
              ? "bg-white border-brand-orange shadow-md text-brand-navy ring-1 ring-brand-orange/20"
              : "bg-white/70 border-slate-200 hover:border-slate-300 text-slate-600"
          }`}
        >
          <div
            className={`h-10 w-10 rounded-xl flex items-center justify-center mb-2 transition-colors ${
              choice === "individual"
                ? "bg-orange-50 text-brand-orange"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            <User className="h-5 w-5" />
          </div>
          <span className="font-bold text-sm">عضو مستقل / متطوع</span>
          <span className="text-[11px] text-slate-400 mt-1 leading-snug">
            إنجاز المهام، كسب الخبرة، وبناء جواز التطوع الرقمي المعتمد
          </span>
        </button>
      </div>

      {/* Form Container */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 shadow-sm max-w-2xl mx-auto">
        <div className="mb-6">
          <GoogleSignInButton
            callbackUrl="/dashboard"
            showDivider
            dividerText="أو التسجيل بالبريد الإلكتروني"
          />
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{success}</span>
          </div>
        )}

        {/* FORM 1 & 2: TEAMS (VOLUNTEER OR ACADEMIC) */}
        {(choice === "volunteer_team" || choice === "academic_team") && (
          <form onSubmit={handleTeamSubmit} className="space-y-5">
            <div className="border-b border-slate-100 pb-4 mb-4">
              <h2 className="text-lg font-bold text-brand-navy flex items-center gap-2">
                {choice === "academic_team" ? (
                  <>
                    <GraduationCap className="h-5 w-5 text-brand-orange" />
                    <span>بيانات الفريق الأكاديمي والبحثي</span>
                  </>
                ) : (
                  <>
                    <Building2 className="h-5 w-5 text-brand-orange" />
                    <span>بيانات المنظمة / الفريق التطوعي</span>
                  </>
                )}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {choice === "academic_team"
                  ? "إدارة مهام البحث العلمي، تعيين المحاور، وتوثيق الساعات البحثية بإشراف أكاديمي."
                  : "إدارة أعضاء الفريق، الهيكل التنظيمي، اعتماد الساعات الميدانية، واستخراج الجواز المؤسسي."}
              </p>
            </div>

            {/* Team Logo */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                شعار المنظمة أو الفريق (اختياري)
              </label>
              <div className="flex items-center gap-4 p-3 border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                {tLogoPreview ? (
                  <img
                    src={tLogoPreview}
                    alt="معاينة شعار الفريق"
                    className="h-14 w-14 rounded-2xl object-cover ring-2 ring-brand-orange shrink-0"
                  />
                ) : (
                  <div className="h-14 w-14 rounded-2xl bg-slate-200 flex items-center justify-center text-slate-500 shrink-0 font-bold">
                    <Building2 className="h-6 w-6 text-slate-400" />
                  </div>
                )}
                <div className="space-y-1 flex-1 min-w-0">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => handleImageSelect(e, setTLogoFile, setTLogoPreview)}
                    className="text-xs text-slate-500 file:ml-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-brand-navy file:text-white hover:file:bg-brand-navy-light cursor-pointer max-w-full"
                  />
                  <p className="text-[11px] text-slate-400">الحد الأقصى 2 ميجابايت (PNG أو JPG أو WebP)</p>
                </div>
                {tLogoPreview && (
                  <button
                    type="button"
                    onClick={() => {
                      setTLogoFile(null);
                      setTLogoPreview("");
                    }}
                    className="text-xs text-red-500 hover:text-red-700 font-medium"
                  >
                    إزالة
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  اسم {choice === "academic_team" ? "الفريق الأكاديمي / المختبر" : "الفريق / المنظمة"} *
                </label>
                <input
                  type="text"
                  required
                  value={tTeamName || ""}
                  onChange={(e) => handleTeamNameChange(e.target.value)}
                  placeholder={
                    choice === "academic_team"
                      ? "مثال: مجموعة أبحاث الذكاء الاصطناعي"
                      : "مثال: مؤسسة الأمل للإغاثة والتنمية"
                  }
                  className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  المعرف الفريد للمنظمة (Slug) *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={tTeamSlug || ""}
                    onChange={(e) => setTTeamSlug(e.target.value)}
                    placeholder="ai-research-group"
                    className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-mono text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  اسم المسؤول / قائد الفريق *
                </label>
                <input
                  type="text"
                  required
                  value={tLeaderName || ""}
                  onChange={(e) => setTLeaderName(e.target.value)}
                  placeholder="مثال: طارق منصور"
                  className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  البريد الإلكتروني المهني للقائد *
                </label>
                <input
                  type="email"
                  required
                  value={tEmail || ""}
                  onChange={(e) => setTEmail(e.target.value)}
                  placeholder="leader@example.org"
                  className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
                />
              </div>
            </div>

            {/* Academic Specific: Advisor Email */}
            {choice === "academic_team" && (
              <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200 space-y-2">
                <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
                  <BookOpen className="h-4 w-4 text-amber-600" />
                  <span>بيانات المشرف الأكاديمي (اختياري)</span>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    البريد الإلكتروني للبروفيسور / المشرف الجامعي
                  </label>
                  <input
                    type="email"
                    value={tAdvisorEmail || ""}
                    onChange={(e) => setTAdvisorEmail(e.target.value)}
                    placeholder="advisor@university.edu"
                    className="block w-full px-3.5 py-2 border border-slate-200 bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    سيتاح للمشرف اعتماد التقارير العلمية وساعات العمل البحثية الصادرة عن فريقكم.
                  </p>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                كلمة المرور *
              </label>
              <input
                type="password"
                required
                value={tPassword || ""}
                onChange={(e) => setTPassword(e.target.value)}
                placeholder="6 خانات على الأقل"
                className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                نبذة تعريفية عن نشاط الفريق (اختياري)
              </label>
              <textarea
                rows={3}
                value={tDescription || ""}
                onChange={(e) => setTDescription(e.target.value)}
                placeholder="ملخص يوضح أهداف الفريق، مجال المبادرات أو التخصص البحثي..."
                className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                الموقع الإلكتروني أو الرابط التعريفي (اختياري)
              </label>
              <input
                type="url"
                value={tWebsite || ""}
                onChange={(e) => setTWebsite(e.target.value)}
                placeholder="https://example.org"
                className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
              />
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-brand-navy shrink-0 mt-0.5" />
              <span>
                سيتم تفعيل مساحة العمل فوراً وإسناد دور المشرف الإداري لحسابك، مع إمكانية إضافة الأقسام ودعوة الأعضاء مباشرة.
              </span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-bold text-sm text-white bg-brand-navy hover:bg-brand-navy-light shadow-md transition-all disabled:opacity-50"
            >
              <span>
                {loading
                  ? "جاري إنشاء الفريق ومساحة العمل..."
                  : choice === "academic_team"
                  ? "تسجيل الفريق العلمي والبحثي"
                  : "تسجيل المؤسسة / الفريق التطوعي"}
              </span>
              <ArrowLeft className="h-4 w-4 text-brand-orange" />
            </button>
          </form>
        )}

        {/* FORM 3: INDIVIDUAL CONTRIBUTOR */}
        {choice === "individual" && (
          <form onSubmit={handleIndividualSubmit} className="space-y-5">
            <div className="border-b border-slate-100 pb-4 mb-4">
              <h2 className="text-lg font-bold text-brand-navy flex items-center gap-2">
                <User className="h-5 w-5 text-brand-orange" />
                <span>بيانات الحساب الفردي (عضو / باحث مستقل)</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                حساب شخصي لاستلام وإنجاز المهام التطوعية، واكتساب ساعات معتمدة ونقاط خبرة وجواز رقمي.
              </p>
            </div>

            {/* Avatar Upload */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                الصورة الشخصية (اختياري)
              </label>
              <div className="flex items-center gap-4 p-3 border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                {vAvatarPreview ? (
                  <img
                    src={vAvatarPreview}
                    alt="معاينة الصورة الشخصية"
                    className="h-14 w-14 rounded-2xl object-cover ring-2 ring-brand-orange shrink-0"
                  />
                ) : (
                  <div className="h-14 w-14 rounded-2xl bg-slate-200 flex items-center justify-center text-slate-500 shrink-0 font-bold">
                    <User className="h-6 w-6 text-slate-400" />
                  </div>
                )}
                <div className="space-y-1 flex-1 min-w-0">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => handleImageSelect(e, setVAvatarFile, setVAvatarPreview)}
                    className="text-xs text-slate-500 file:ml-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-brand-navy file:text-white hover:file:bg-brand-navy-light cursor-pointer max-w-full"
                  />
                  <p className="text-[11px] text-slate-400">الحد الأقصى 2 ميجابايت (PNG أو JPG أو WebP)</p>
                </div>
                {vAvatarPreview && (
                  <button
                    type="button"
                    onClick={() => {
                      setVAvatarFile(null);
                      setVAvatarPreview("");
                    }}
                    className="text-xs text-red-500 hover:text-red-700 font-medium"
                  >
                    إزالة
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                الاسم الكامل *
              </label>
              <input
                type="text"
                required
                value={vName || ""}
                onChange={(e) => setVName(e.target.value)}
                placeholder="مثال: ليلى أحمد"
                className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                البريد الإلكتروني *
              </label>
              <input
                type="email"
                required
                value={vEmail || ""}
                onChange={(e) => setVEmail(e.target.value)}
                placeholder="layla@example.com"
                className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                كلمة المرور *
              </label>
              <input
                type="password"
                required
                value={vPassword || ""}
                onChange={(e) => setVPassword(e.target.value)}
                placeholder="6 خانات على الأقل"
                className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                المسمى أو الصفة المهنية (اختياري)
              </label>
              <input
                type="text"
                value={vHeadline || ""}
                onChange={(e) => setVHeadline(e.target.value)}
                placeholder="مثال: منسق لوجستي وإغاثي ميداني / باحث في العلوم البيئية"
                className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                المهارات والخبرات (مفصولة بفواصل)
              </label>
              <input
                type="text"
                value={vSkills || ""}
                onChange={(e) => setVSkills(e.target.value)}
                placeholder="إسعافات أولية، تنظيم ميداني، تحليل بيانات، كتابة تقارير"
                className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
              />
            </div>

            <div className="pt-2">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={vIsPublic}
                  onChange={(e) => setVIsPublic(e.target.checked)}
                  className="h-4 w-4 text-brand-orange focus:ring-brand-orange rounded border-slate-300"
                />
                <span className="text-xs text-slate-700 font-medium">
                  إتاحة ملف الجواز الرقمي للعامة وعرض الإنجازات في دليل الكفاءات
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-bold text-sm text-white bg-brand-orange hover:bg-brand-orange-hover shadow-md transition-all disabled:opacity-50"
            >
              <span>{loading ? "جاري إنشاء الحساب..." : "إنشاء حساب مساهم مستقل"}</span>
              <ArrowLeft className="h-4 w-4" />
            </button>
          </form>
        )}

        {/* Bottom Link to Sign In */}
        <div className="mt-8 pt-6 border-t border-slate-100 text-center text-xs text-slate-600">
          <span>لديك حساب بالفعل على فولنثيوس؟ </span>
          <Link href="/login" className="font-bold text-brand-orange hover:underline mr-1">
            تسجيل الدخول هنا
          </Link>
        </div>
      </div>
    </div>
  );
}
