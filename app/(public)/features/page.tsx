import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Sparkles,
  Zap,
  CheckCircle2,
  ShieldCheck,
  Send,
  Smartphone,
  Award,
  Layers,
  Users,
  FileCheck,
  QrCode,
  ArrowRight,
  TrendingUp,
  Clock,
  Building2,
  Lock,
} from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";

export const metadata: Metadata = {
  title: "Platform Features | Voluntheus",
  description:
    "Explore the next-generation volunteer coordination suite: Smart Task Matching, Volunteer Passport, Automated Workflows, and Mobile-First Approvals.",
};

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-orange-500 selection:text-white">
      <PublicHeader />

      <main className="flex-1 py-16 px-4 md:px-8 max-w-7xl mx-auto w-full space-y-16">
        {/* Header Hero */}
        <div className="text-center space-y-4 max-w-3xl mx-auto pt-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs font-mono font-bold tracking-wide">
            <Sparkles className="h-3.5 w-3.5 text-orange-400" />
            <span>ENTERPRISE VOLUNTEER PLATFORM</span>
          </div>

          <h1 className="text-3xl md:text-5xl font-black tracking-tight text-white leading-tight">
            Next-Gen Architecture for <br />
            <span className="bg-gradient-to-r from-orange-400 via-orange-500 to-amber-300 bg-clip-text text-transparent">
              Decentralized Community Relief
            </span>
          </h1>

          <p className="text-slate-400 text-sm md:text-base leading-relaxed">
            Voluntheus replaces fragmented spreadsheets and lost volunteer hours with
            cryptographic hour verification, automated Telegram dispatching, and portable digital passports.
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/register"
              className="px-6 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs tracking-wide shadow-lg shadow-orange-500/25 transition-all flex items-center gap-2"
            >
              <span>Get Started Free</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/reviews"
              className="px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-semibold text-xs transition-all"
            >
              Read Verified Reviews
            </Link>
          </div>
        </div>

        {/* Bento Grid Container */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {/* Card 1: Smart Task Matching (Span 2) */}
          <div className="md:col-span-2 rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-900/40 border border-slate-800/90 p-7 relative overflow-hidden group hover:border-orange-500/40 transition-all duration-300 shadow-xl">
            <div className="absolute top-0 right-0 w-64 h-64 bg-orange-500/5 rounded-full blur-3xl pointer-events-none group-hover:bg-orange-500/10 transition-colors" />

            <div className="space-y-4 relative z-10">
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-xl bg-orange-500/10 text-orange-400 border border-orange-500/20">
                  <Zap className="h-6 w-6" />
                </div>
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-orange-400 bg-orange-500/10 px-2.5 py-1 rounded-full border border-orange-500/20">
                  AI Matching Engine
                </span>
              </div>

              <div>
                <h3 className="text-xl font-bold text-white tracking-tight">
                  Smart Task & Competency Matching
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed max-w-md">
                  Automatically pairs available volunteers with open field operations based on certified skillsets, department clearances, and availability status.
                </p>
              </div>

              {/* Visual preview */}
              <div className="pt-3 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                  <span className="text-slate-500 text-[10px] block font-mono">COMPATIBILITY</span>
                  <span className="text-emerald-400 font-bold text-sm">98.4% Match</span>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Medical Aid & First Aid</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                  <span className="text-slate-500 text-[10px] block font-mono">STATUS SYNC</span>
                  <span className="text-orange-400 font-bold text-sm">Real-time</span>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Excludes Busy / OOO</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                  <span className="text-slate-500 text-[10px] block font-mono">DISPATCH TIME</span>
                  <span className="text-sky-400 font-bold text-sm">&lt; 2 Minutes</span>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Direct Bot Ping</span>
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: The Volunteer Passport (Span 2) */}
          <div className="md:col-span-1 lg:col-span-2 rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-900/40 border border-slate-800/90 p-7 relative overflow-hidden group hover:border-orange-500/40 transition-all duration-300 shadow-xl">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-xl bg-orange-500/10 text-orange-400 border border-orange-500/20">
                  <Award className="h-6 w-6" />
                </div>
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                  Verifiable Credential
                </span>
              </div>

              <div>
                <h3 className="text-xl font-bold text-white tracking-tight">
                  The Volunteer Passport (Exportable CV)
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Every logged hour is cryptographically stamped into a permanent, portable digital CV with a dynamic QR code for public employer and university verification.
                </p>
              </div>

              {/* Visual credential chip */}
              <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-orange-500 text-white font-bold text-xs">
                    <QrCode className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="font-bold text-xs text-white block">Official Verified Ledger</span>
                    <span className="text-[10px] text-slate-400 font-mono">https://voluntheus.pmthiq.online/verify</span>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded">
                  Active
                </span>
              </div>
            </div>
          </div>

          {/* Card 3: Automated Telegram Workflows (Span 1 or 2) */}
          <div className="md:col-span-1 lg:col-span-2 rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-900/40 border border-slate-800/90 p-7 relative overflow-hidden group hover:border-orange-500/40 transition-all duration-300 shadow-xl">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20">
                  <Send className="h-6 w-6" />
                </div>
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-sky-400 bg-sky-500/10 px-2.5 py-1 rounded-full border border-sky-500/20">
                  Two-Way Telegram Bot
                </span>
              </div>

              <div>
                <h3 className="text-xl font-bold text-white tracking-tight">
                  Automated Two-Way Bot Workflows
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Volunteers receive instant mobile Telegram alerts on assignments and can tap <strong>[Accept Task]</strong> or <strong>[Mark as Completed]</strong> without opening a browser.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                  <span>@VoluntheusBot</span>
                  <span className="text-emerald-400">Connected</span>
                </div>
                <div className="flex gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-sky-500/20 text-sky-300 font-semibold text-[10px]">
                    ✓ Accept Task
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-semibold text-[10px]">
                    ✓ Complete Task
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Card 4: Mobile-First Approvals (Span 2) */}
          <div className="md:col-span-2 rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-900/40 border border-slate-800/90 p-7 relative overflow-hidden group hover:border-orange-500/40 transition-all duration-300 shadow-xl">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <Smartphone className="h-6 w-6" />
                </div>
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                  Touch-Optimized
                </span>
              </div>

              <div>
                <h3 className="text-xl font-bold text-white tracking-tight">
                  Mobile-First Quick Approvals
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Coordinators on the ground can audit proof artifacts on any smartphone. Massive, touch-friendly buttons lock verified hours or trigger a slide-up rejection drawer with zero friction.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-800/40 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span className="text-xs font-semibold text-emerald-300">1-Tap Hour Lock</span>
                </div>
                <div className="p-3 rounded-xl bg-red-950/30 border border-red-800/40 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-red-400 shrink-0" />
                  <span className="text-xs font-semibold text-red-300">Drawer Mediation</span>
                </div>
              </div>
            </div>
          </div>

          {/* Card 5: Dynamic Team Branding */}
          <div className="rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-900/40 border border-slate-800/90 p-6 relative overflow-hidden group hover:border-orange-500/40 transition-all duration-300 shadow-xl">
            <div className="space-y-3">
              <div className="p-2.5 rounded-xl bg-orange-500/10 text-orange-400 border border-orange-500/20 w-fit">
                <Building2 className="h-5 w-5" />
              </div>
              <h4 className="font-bold text-white text-base">Dynamic Team Branding</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Organizations customize custom brand colors, upload official director signatures, and brand all public credentials.
              </p>
            </div>
          </div>

          {/* Card 6: Out of Office & Busy Status */}
          <div className="rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-900/40 border border-slate-800/90 p-6 relative overflow-hidden group hover:border-orange-500/40 transition-all duration-300 shadow-xl">
            <div className="space-y-3">
              <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 w-fit">
                <Clock className="h-5 w-5" />
              </div>
              <h4 className="font-bold text-white text-base">Out of Office / Busy State</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Volunteers set temporary busy windows during exam periods or vacations, automatically pausing tasks and signaling availability.
              </p>
            </div>
          </div>

          {/* Card 7: Editable Task Templates */}
          <div className="rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-900/40 border border-slate-800/90 p-6 relative overflow-hidden group hover:border-orange-500/40 transition-all duration-300 shadow-xl">
            <div className="space-y-3">
              <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20 w-fit">
                <Layers className="h-5 w-5" />
              </div>
              <h4 className="font-bold text-white text-base">Task Templates</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Standardize event organizing, social content, and research briefs with 1-click prefilled task assignments.
              </p>
            </div>
          </div>

          {/* Card 8: Tamper-Evident Ledger */}
          <div className="rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-900/40 border border-slate-800/90 p-6 relative overflow-hidden group hover:border-orange-500/40 transition-all duration-300 shadow-xl">
            <div className="space-y-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 w-fit">
                <Lock className="h-5 w-5" />
              </div>
              <h4 className="font-bold text-white text-base">Decentralized Security</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Every verified certificate is permanently recorded with a unique SHA verification code preventing fake hour inflation.
              </p>
            </div>
          </div>
        </div>

        {/* CTA Banner */}
        <div className="rounded-3xl bg-gradient-to-r from-orange-600 to-amber-600 p-8 md:p-12 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xl">
          <div className="space-y-2 text-center md:text-left">
            <h3 className="text-2xl md:text-3xl font-black tracking-tight">
              Ready to modernize your volunteer organization?
            </h3>
            <p className="text-orange-100 text-xs md:text-sm max-w-xl leading-relaxed">
              Launch your organization workspace in less than 60 seconds with verified impact tracking.
            </p>
          </div>

          <Link
            href="/register"
            className="px-6 py-3.5 rounded-xl bg-slate-950 text-white hover:bg-slate-900 font-bold text-xs tracking-wide shadow-xl transition-all shrink-0 flex items-center gap-2"
          >
            <span>Register Your Team</span>
            <ArrowRight className="h-4 w-4 text-orange-400" />
          </Link>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
