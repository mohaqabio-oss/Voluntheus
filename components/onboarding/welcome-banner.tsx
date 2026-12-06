"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, ArrowDown, X, ShieldCheck } from "lucide-react";

export function WelcomeOnboardingBanner() {
  const searchParams = useSearchParams();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (searchParams.get("welcome") === "true") {
      setVisible(true);
      // Clean query param from URL without page reload
      const url = new URL(window.location.href);
      url.searchParams.delete("welcome");
      window.history.replaceState({}, "", url.pathname);
    }
  }, [searchParams]);

  if (!visible) return null;

  const scrollToTeams = () => {
    const el = document.getElementById("verified-teams");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div
      dir="rtl"
      className="sticky top-16 z-30 w-full border-b border-brand-orange/40 bg-gradient-to-r from-brand-navy-dark via-brand-navy to-brand-navy-dark text-white px-4 py-3.5 shadow-xl transition-all animate-in fade-in slide-in-from-top-3"
      role="status"
      aria-live="polite"
    >
      <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-3 text-start">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-orange">
                مرحباً بك في المنصة
              </span>
              <span className="inline-flex items-center gap-1 rounded bg-slate-800/80 px-2 py-0.5 text-[10px] text-slate-300 border border-slate-700">
                <ShieldCheck className="h-3 w-3 text-brand-orange" />
                <span>حساب موثق</span>
              </span>
            </div>
            <p className="text-sm font-semibold text-slate-100">
              تم إنشاء حسابك بنجاح! تصفح الفرق المعتمدة في الأسفل وقدم طلب انضمامك للبدء.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
          <button
            type="button"
            onClick={scrollToTeams}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-orange text-white text-xs font-bold hover:bg-brand-orange-hover shadow-md transition-all active:scale-95"
          >
            <span>استعراض الفرق المعتمدة</span>
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setVisible(false)}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="إغلاق التنبيه"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
