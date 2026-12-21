"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Users,
  Building2,
} from "lucide-react";

interface HeroProps {
  customShortcutUrl?: string;
  customShortcutText?: string;
  heroBadge?: string;
  heroTitle?: string;
  heroSubtitle?: string;
}

export function Hero({
  customShortcutUrl = "https://pmthiq.online",
  customShortcutText = "فريق بروميثيوس التطوعي",
  heroBadge = "منظومة توثيق الأثر والخدمة المجتمعية",
  heroTitle = "مع فولنثيوس",
  heroSubtitle = "نظّم، طوّر، ووثّق",
}: HeroProps) {
  const words = ["أنجز", "تطوع", "بادر", "شارك", "أبدع"];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % words.length);
    }, 2400);
    return () => clearInterval(interval);
  }, [words.length]);

  return (
    <section
      dir="rtl"
      className="relative overflow-hidden bg-slate-950 text-white pt-20 pb-28 lg:pt-28 lg:pb-36 border-b border-slate-800/80 selection:bg-orange-500 selection:text-white"
    >
      {/* Ambient background glow effects */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[400px] bg-orange-500/15 blur-[140px] rounded-full pointer-events-none" />
      <div className="absolute top-1/2 right-10 w-96 h-96 bg-amber-500/10 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-10 left-10 w-80 h-80 bg-orange-600/10 blur-[100px] rounded-full pointer-events-none" />

      {/* Subtle grid pattern overlay */}
      <div
        className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b15_1px,transparent_1px),linear-gradient(to_bottom,#1e293b15_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none"
      />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 text-center space-y-8">
        {/* Top Tag Pill */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-4 py-1.5 text-xs font-semibold text-orange-400 shadow-inner backdrop-blur-md"
        >
          <Sparkles className="h-3.5 w-3.5 text-orange-400" />
          <span>{heroBadge}</span>
          <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
          <span className="text-slate-300 font-medium">سحابية ومفتوحة للجميع</span>
        </motion.div>

        {/* Dynamic Animated Arabic Main Title */}
        <div className="space-y-3">
          {/* Top Static Text */}
          <motion.h2
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-100"
          >
            {heroTitle}
          </motion.h2>

          {/* Animated Rotating Word Container */}
          <div className="h-20 sm:h-28 flex items-center justify-center overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.span
                key={words[index]}
                initial={{ opacity: 0, y: 40, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -40, scale: 0.95 }}
                transition={{ duration: 0.45, ease: "easeOut" }}
                className="text-5xl sm:text-7xl lg:text-8xl font-black text-orange-500 tracking-tight block drop-shadow-sm font-sans"
              >
                {words[index]}
              </motion.span>
            </AnimatePresence>
          </div>

          {/* Bottom Static Text */}
          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-300"
          >
            {heroSubtitle}
          </motion.p>
        </div>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mx-auto max-w-2xl text-base sm:text-lg text-slate-300 leading-relaxed font-normal"
        >
          المنصة السحابية الموثوقة لإدارة الفرق التطوعية، تدقيق ساعات الخدمة المجتمعية، وبناء سجل إنجاز رقمي موثق ومتاح للعامة بكل شفافية واحترافية.
        </motion.p>

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2"
        >
          <Link
            href="/register"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-xl bg-orange-500 text-white text-sm font-bold hover:bg-orange-600 shadow-lg shadow-orange-500/20 transition-all hover:scale-[1.02] active:scale-95"
          >
            <span>ابدأ الآن</span>
            <ArrowLeft className="h-4 w-4" />
          </Link>

          <Link
            href="/login"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-200 text-sm font-semibold hover:bg-slate-800 hover:text-white hover:border-slate-500 shadow-sm transition-all"
          >
            <span>تسجيل الدخول</span>
          </Link>

          <Link
            href="/explore/teams"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-transparent border border-slate-800 text-slate-400 text-sm font-semibold hover:text-slate-200 hover:bg-slate-900/50 transition-all"
          >
            <Building2 className="h-4 w-4 text-orange-400" />
            <span>استكشف الفرق المعتمدة</span>
          </Link>
        </motion.div>

        {/* Founding Partner Shortcut Link strictly pointing to https://pmthiq.online */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="pt-4"
        >
          <a
            href={customShortcutUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-slate-900/90 border border-orange-500/30 text-xs text-slate-300 hover:text-white hover:border-orange-500 transition-all group shadow-sm"
          >
            <div className="h-2 w-2 rounded-full bg-orange-500 animate-ping" />
            <span className="text-slate-400">الشريك المؤسس والملهم:</span>
            <span className="font-bold text-white group-hover:text-orange-400 transition-colors">
              {customShortcutText}
            </span>
            <ExternalLink className="h-3.5 w-3.5 text-orange-400 group-hover:-translate-x-0.5 transition-transform" />
          </a>
        </motion.div>

        {/* Trust Metrics */}
        <div className="pt-10 grid grid-cols-2 md:grid-cols-4 gap-3 max-w-4xl mx-auto border-t border-slate-800/80 text-center">
          <div className="p-3.5 rounded-xl bg-slate-900/50 border border-slate-800/60">
            <span className="block text-2xl sm:text-3xl font-black text-white font-mono">100%</span>
            <span className="text-xs text-slate-400 font-medium">ساعات موثقة ومدققة</span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-900/50 border border-slate-800/60">
            <span className="block text-2xl sm:text-3xl font-black text-orange-500 font-mono">فوري</span>
            <span className="text-xs text-slate-400 font-medium">إشعارات بوت تليجرام</span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-900/50 border border-slate-800/60">
            <span className="block text-2xl sm:text-3xl font-black text-white font-mono">عام</span>
            <span className="text-xs text-slate-400 font-medium">سجل إنجاز رقمي مفتوح</span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-900/50 border border-slate-800/60">
            <span className="block text-2xl sm:text-3xl font-black text-amber-500 font-mono">عادل</span>
            <span className="text-xs text-slate-400 font-medium">بروتوكول فض النزاعات</span>
          </div>
        </div>
      </div>
    </section>
  );
}
