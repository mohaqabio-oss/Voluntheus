import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Send, ShieldCheck, MessageSquare } from "lucide-react";

export function PublicFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white py-12 px-4 md:px-8 text-xs text-brand-muted">
      <div className="mx-auto max-w-6xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <Image
            src="/assets/logo.png"
            alt="Voluntheus Logo"
            width={28}
            height={28}
            className="h-7 w-7 object-contain"
          />
          <div>
            <span className="font-bold text-brand-dark text-sm block">فولنثيوس • Voluntheus</span>
            <span className="text-[11px] text-slate-400">
              المنصة المعتمدة لتوثيق ساعات الأثر وإدارة الفرق الأكاديمية والمجتمعية
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-6">
          <Link href="/explore/teams" className="hover:text-brand-orange transition-colors font-medium">
            استكشاف الفرق والمنظمات
          </Link>
          <Link href="/dashboard/hall-of-fame" className="hover:text-brand-orange transition-colors font-medium">
            لوحة الشرف والتميز
          </Link>
          <Link href="/feedback" className="hover:text-brand-orange transition-colors font-medium flex items-center gap-1">
            <MessageSquare className="h-3 w-3 text-brand-orange" />
            <span>المقترحات والشكاوى</span>
          </Link>
          <Link href="/about" className="hover:text-brand-orange transition-colors">
            عن المنصة
          </Link>
          <Link href="/terms" className="hover:text-brand-orange transition-colors">
            الشروط والأحكام
          </Link>
          <Link href="/privacy" className="hover:text-brand-orange transition-colors">
            سياسة الخصوصية
          </Link>
          <div className="flex items-center gap-1.5 text-sky-600 font-mono">
            <Send className="h-3 w-3" />
            <span>@VoluntheusBot</span>
          </div>
        </div>

        <div className="text-center md:text-end flex flex-col md:items-end gap-1">
          <p>© {new Date().getFullYear()} Voluntheus. جميع الحقوق وسجلات الأثر موثقة رقمياً.</p>
          <Link
            href="/admin-login"
            className="text-[10px] text-slate-400 hover:text-slate-600 transition-colors inline-flex items-center gap-1 mt-1 opacity-70 hover:opacity-100"
            title="بوابة إدارة النظام العامة"
          >
            <ShieldCheck className="h-2.5 w-2.5" />
            <span>دخول إدارة النظام</span>
          </Link>
        </div>
      </div>
    </footer>
  );
}
