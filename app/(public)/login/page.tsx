"use client";

import React, { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import {
  Mail,
  Lock,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { GoogleSignInButton } from "@/components/auth/google-signin-button";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const registered = searchParams?.get("registered");
  const authError = searchParams?.get("error");
  const rawCallbackUrl = searchParams?.get("callbackUrl");
  const callbackUrl =
    rawCallbackUrl && rawCallbackUrl.startsWith("/") ? rawCallbackUrl : "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    authError ? "بيانات الدخول غير صحيحة أو تعذّرت المصادقة." : null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("يرجى إدخال البريد الإلكتروني وكلمة المرور.");
      return;
    }

    setLoading(true);
    try {
      const res = await signIn("credentials", {
        email: email.toLowerCase().trim(),
        password,
        redirect: false,
      });

      if (res?.error) {
        setError("البريد الإلكتروني أو كلمة المرور غير صحيحة.");
        setLoading(false);
      } else {
        router.push(callbackUrl);
        router.refresh();
      }
    } catch (err: any) {
      setError(err?.message || "حدث خطأ غير متوقع أثناء تسجيل الدخول.");
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-8 shadow-xs max-w-md mx-auto space-y-5">
      {registered && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700 flex items-center gap-2.5">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>تم إنشاء حسابك بنجاح! يمكنك تسجيل الدخول الآن.</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 flex items-center gap-2.5">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Optional Google OAuth Sign-In */}
      <GoogleSignInButton callbackUrl={callbackUrl} showDivider />

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="block text-xs font-bold text-[#0F172A] mb-1.5"
          >
            البريد الإلكتروني
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 start-0 ps-3.5 flex items-center pointer-events-none text-[#475569]">
              <Mail className="h-4 w-4" />
            </div>
            <input
              id="login-email"
              type="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@organization.org"
              className="block w-full min-h-[44px] ps-10 pe-3.5 py-2.5 border border-[#E2E8F0] rounded-xl text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#0D9488] focus:border-transparent transition-all text-start"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-xs font-bold text-[#0F172A] mb-1.5"
          >
            كلمة المرور
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 start-0 ps-3.5 flex items-center pointer-events-none text-[#475569]">
              <Lock className="h-4 w-4" />
            </div>
            <input
              id="login-password"
              type="password"
              required
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="block w-full min-h-[44px] ps-10 pe-3.5 py-2.5 border border-[#E2E8F0] rounded-xl text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#0D9488] focus:border-transparent transition-all text-start"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full min-h-[46px] flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-bold text-sm text-white bg-[#0D9488] hover:bg-[#0F766E] shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
        >
          <span>{loading ? "جارٍ تسجيل الدخول..." : "تسجيل الدخول"}</span>
          <ArrowLeft className="h-4 w-4" />
        </button>
      </form>

      <div className="pt-5 border-t border-[#E2E8F0] text-center text-xs text-[#475569]">
        <span>ليس لديك حساب بعد؟ </span>
        <Link
          href="/register"
          className="font-bold text-[#0D9488] hover:underline"
        >
          إنشاء حساب جديد
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div
      dir="rtl"
      className="min-h-[calc(100vh-8rem)] bg-[#F8FAFC] py-12 sm:py-20 px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-xl mx-auto">
        <div className="text-center space-y-3 mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488] text-xs font-bold">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>بوابة الدخول الموثقة</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
            تسجيل الدخول إلى فولنثيوس
          </h1>
          <p className="text-sm text-[#475569] max-w-md mx-auto">
            ادخل إلى مساحة عمل فريقك، تابع مهامك، واستعرض سجلك التطوعي الموثق.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="text-center py-8 text-sm text-[#475569]">
              جارٍ تحميل نموذج الدخول...
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
