"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Globe, MessageSquare } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";

export function PublicHeader() {
  const { language, toggleLanguage, isArabic, t } = useLanguage();

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200 bg-white/90 backdrop-blur-md px-4 md:px-8 shadow-xs">
      <Link href="/" className="flex items-center gap-3">
        <Image
          src="/assets/logo.png"
          alt="Voluntheus Logo"
          width={36}
          height={36}
          className="h-9 w-9 object-contain"
          priority
        />
        <div className="flex flex-col">
          <span className="font-bold text-lg text-brand-navy tracking-tight leading-none">Voluntheus</span>
          <span className="text-[10px] text-slate-400 font-medium leading-tight">فولنثيوس للأثر المدني</span>
        </div>
      </Link>

      <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
        <Link href="/features" className="hover:text-brand-orange transition-colors">
          {t("nav.features", "المميزات")}
        </Link>
        <Link href="/reviews" className="hover:text-brand-orange transition-colors">
          {t("nav.reviews", "آراء الشركاء")}
        </Link>
        <Link href="/about" className="hover:text-brand-orange transition-colors">
          {t("nav.about", "عن المنصة")}
        </Link>
        <Link href="/feedback" className="flex items-center gap-1 hover:text-brand-orange transition-colors text-brand-orange font-semibold">
          <MessageSquare className="h-3.5 w-3.5" />
          <span>{isArabic ? "تقديم مقترح أو بلاغ" : "Feedback"}</span>
        </Link>
        <Link href="/terms" className="hover:text-brand-orange transition-colors">
          {t("nav.terms", "الشروط والأحكام")}
        </Link>
        <Link href="/privacy" className="hover:text-brand-orange transition-colors">
          {t("nav.privacy", "الخصوصية")}
        </Link>
      </nav>

      <div className="flex items-center gap-2.5">
        <button
          onClick={toggleLanguage}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 hover:bg-slate-50 text-slate-700 transition-colors"
          title={isArabic ? "Switch to English" : "التحويل إلى العربية"}
        >
          <Globe className="h-3.5 w-3.5 text-slate-500" />
          <span className="font-mono font-bold">{language === "ar" ? "English" : "العربية"}</span>
        </button>

        <Link
          href="/auth/login"
          className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-brand-navy hover:bg-slate-100 transition-colors"
        >
          {t("nav.signin", "تسجيل الدخول")}
        </Link>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-orange text-white text-xs font-bold hover:bg-brand-orange-hover shadow-sm transition-colors"
        >
          <span>{t("nav.workspace", "مساحة العمل")}</span>
          {isArabic ? <ArrowLeft className="h-3.5 w-3.5" /> : <ArrowRight className="h-3.5 w-3.5" />}
        </Link>
      </div>
    </header>
  );
}
