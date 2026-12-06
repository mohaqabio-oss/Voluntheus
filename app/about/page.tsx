import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Award, ShieldCheck, HeartHandshake, CheckCircle2, ArrowRight } from "lucide-react";
import { getMasterAdminSettings } from "@/lib/actions/settings";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";

export const metadata: Metadata = {
  title: "About | Voluntheus",
  description: "Learn about Voluntheus and our mission to verify and honor community volunteer impact.",
};

export default async function AboutPage() {
  const res = await getMasterAdminSettings();
  const settings = res.data;

  return (
    <div className="min-h-screen bg-brand-bg flex flex-col justify-between">
      <PublicHeader />

      <main className="flex-1 py-16 px-4 md:px-8">
        <div className="mx-auto max-w-4xl space-y-12">
          {/* Header */}
          <div className="text-center space-y-4">
            <div className="mx-auto flex justify-center mb-4">
              <Image
                src="/assets/logo.png"
                alt="Voluntheus Official Logo"
                width={96}
                height={96}
                className="h-24 w-24 object-contain drop-shadow-md hover:scale-105 transition-transform"
                priority
              />
            </div>
            <h1 className="text-3xl md:text-5xl font-extrabold text-brand-navy tracking-tight">
              Verified Impact for Real-World Good
            </h1>
            <p className="text-sm md:text-base text-brand-muted max-w-2xl mx-auto leading-relaxed">
              Voluntheus transforms volunteer work from unverified claims on resumes into undeniably authenticated, coordinator-audited public portfolios.
            </p>
          </div>

          {/* Core Pillars Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3">
              <div className="p-2.5 rounded-xl bg-orange-50 text-brand-orange w-fit">
                <Award className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-brand-dark text-base">Verified Portfolios</h3>
              <p className="text-xs text-brand-muted leading-relaxed">
                Hours and completed deliverables are locked into public portfolios only when audited and approved by accredited coordinators.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3">
              <div className="p-2.5 rounded-xl bg-blue-50 text-brand-navy w-fit">
                <ShieldCheck className="h-6 w-6 text-sky-600" />
              </div>
              <h3 className="font-bold text-brand-dark text-base">Dispute Mediation</h3>
              <p className="text-xs text-brand-muted leading-relaxed">
                A built-in mediation mechanism empowers volunteers to claim fair hours with transparent evidence and coordinator compromise.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3">
              <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 w-fit">
                <HeartHandshake className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-brand-dark text-base">Multi-Tenant Tenancy</h3>
              <p className="text-xs text-brand-muted leading-relaxed">
                Grassroots organizations manage initiatives, dispatch tasks, and engage dedicated volunteer communities in isolated workspaces.
              </p>
            </div>
          </div>

          {/* Mission Content from CMS */}
          {settings?.aboutUs && settings.aboutUs.trim() !== "" ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-8 md:p-12 shadow-sm space-y-4">
              <h2 className="text-xl font-bold text-brand-navy">Our Mission</h2>
              <div className="prose prose-slate max-w-none text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                {settings.aboutUs}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-slate-200 p-8 md:p-12 shadow-sm space-y-2 text-center">
              <h2 className="text-xl font-bold text-brand-navy">About Voluntheus</h2>
              <p className="text-xs text-brand-muted max-w-md mx-auto">
                Content is currently managed directly via the Master Admin CMS.
              </p>
            </div>
          )}

          {/* CTA Box */}
          <div className="bg-brand-navy rounded-3xl p-8 md:p-12 text-white text-center space-y-4 shadow-lg">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Ready to showcase your community impact?</h2>
            <p className="text-xs md:text-sm text-slate-300 max-w-lg mx-auto">
              Join active relief organizations and build your verified portfolio today.
            </p>
            <div className="pt-2">
              <Link
                href="/auth/login"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-orange text-white text-xs font-bold hover:bg-brand-orange-hover shadow-md transition-all"
              >
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
