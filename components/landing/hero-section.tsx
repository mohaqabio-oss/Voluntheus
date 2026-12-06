import React from "react";
import Link from "next/link";
import {
  Building2,
  Users,
  ArrowRight,
  Sparkles,
  ExternalLink,
} from "lucide-react";

interface HeroSectionProps {
  heroTitle: string;
  heroSubtitle: string;
  customShortcutUrl?: string;
  customShortcutText?: string;
}

export function HeroSection({
  heroTitle,
  heroSubtitle,
  customShortcutUrl = "",
  customShortcutText = "",
}: HeroSectionProps) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-brand-navy-dark via-brand-navy to-brand-navy text-white pt-16 pb-24 lg:pt-24 lg:pb-32 border-b border-brand-navy-light">
      {/* Ambient background glow effects */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-brand-orange/15 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute top-1/2 right-10 w-96 h-96 bg-brand-amber/10 blur-[100px] rounded-full pointer-events-none" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center space-y-8">
        {/* Tag Pill */}
        <div className="inline-flex items-center gap-2 rounded-full border border-brand-orange/40 bg-brand-orange/10 px-4 py-1.5 text-xs font-semibold text-brand-orange shadow-inner backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Verifiable Impact Network & SaaS</span>
          <span className="h-1 w-1 rounded-full bg-brand-orange" />
          <span className="text-slate-300 font-medium">Built for Civic Teams</span>
        </div>

        {/* Dynamic Main Title */}
        <h1 className="mx-auto max-w-4xl text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.1] text-white">
          {heroTitle}
        </h1>

        {/* Dynamic Subtitle */}
        <p className="mx-auto max-w-2xl text-base sm:text-lg text-slate-300 leading-relaxed font-normal">
          {heroSubtitle}
        </p>

        {/* Primary Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          <Link
            href="/register"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-brand-orange text-white text-sm font-bold hover:bg-brand-orange-hover shadow-lg hover:shadow-brand-orange/20 transition-all hover:scale-[1.02] active:scale-95"
          >
            <span>Get Started</span>
            <ArrowRight className="h-4 w-4" />
          </Link>

          <Link
            href="/explore/teams"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-brand-navy-light/80 border border-slate-600 text-white text-sm font-semibold hover:bg-brand-navy-light hover:border-slate-400 shadow-sm transition-all"
          >
            <Building2 className="h-4 w-4 text-brand-orange" />
            <span>Explore Verified Teams</span>
          </Link>
        </div>

        {/* Origin & Shortcut Banner pointing exactly to https://pmthiq.online */}
        {customShortcutUrl && (
          <div className="pt-6">
            <a
              href={customShortcutUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-brand-navy-dark/90 border border-brand-orange/30 text-xs text-slate-300 hover:text-white hover:border-brand-orange transition-all group shadow-sm"
            >
              <div className="h-2 w-2 rounded-full bg-brand-orange animate-ping" />
              <span className="text-slate-400">Official Founding Partner:</span>
              <span className="font-bold text-white group-hover:text-brand-orange transition-colors">
                {customShortcutText}
              </span>
              <ExternalLink className="h-3.5 w-3.5 text-brand-orange group-hover:translate-x-0.5 transition-transform" />
            </a>
          </div>
        )}

        {/* Impact Stats Grid */}
        <div className="pt-12 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto border-t border-brand-navy-light/60">
          <div className="p-4 rounded-xl bg-brand-navy-dark/60 border border-brand-navy-light/40">
            <span className="block text-2xl sm:text-3xl font-black text-white font-mono">100%</span>
            <span className="text-xs text-slate-400 font-medium">Audit Trail Verification</span>
          </div>
          <div className="p-4 rounded-xl bg-brand-navy-dark/60 border border-brand-navy-light/40">
            <span className="block text-2xl sm:text-3xl font-black text-brand-orange font-mono">Real-Time</span>
            <span className="text-xs text-slate-400 font-medium">Telegram Bot Alerts</span>
          </div>
          <div className="p-4 rounded-xl bg-brand-navy-dark/60 border border-brand-navy-light/40">
            <span className="block text-2xl sm:text-3xl font-black text-white font-mono">Public</span>
            <span className="text-xs text-slate-400 font-medium">Showcase Portfolios</span>
          </div>
          <div className="p-4 rounded-xl bg-brand-navy-dark/60 border border-brand-navy-light/40">
            <span className="block text-2xl sm:text-3xl font-black text-brand-amber font-mono">Fair</span>
            <span className="text-xs text-slate-400 font-medium">Hour Dispute Mediation</span>
          </div>
        </div>
      </div>
    </section>
  );
}
