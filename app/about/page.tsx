import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  Award,
  ShieldCheck,
  HeartHandshake,
  ArrowLeft,
  Target,
  Eye,
  BookOpen,
} from "lucide-react";
import { getMasterAdminSettings } from "@/lib/actions/settings";
import {
  getCachedSiteContent,
  getCachedVisiblePartners,
} from "@/lib/server/site-content-cache";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { PartnersShowcase } from "@/components/public/partners-showcase";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "عن المنصة | فولنثيوس",
  description:
    "تعرّف على رسالة ورؤية منصة فولنثيوس وفريق بروميثيوس في توثيق العمل التطوعي والعلمي وإدارة الفرق باحترافية.",
};

const PILLAR_ICONS = [Award, ShieldCheck, HeartHandshake];

export default async function AboutPage() {
  const [res, siteContent, partners] = await Promise.all([
    getMasterAdminSettings(),
    getCachedSiteContent(),
    getCachedVisiblePartners(),
  ]);
  const settings = res.data;
  const about = siteContent.about;

  const ctaHref =
    about.ctaButtonHref.startsWith("/") && !about.ctaButtonHref.startsWith("//")
      ? about.ctaButtonHref
      : "/register";

  return (
    <div dir="rtl" className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between">
      <PublicHeader />

      <main className="flex-1 py-14 px-4 md:px-8 space-y-14">
        <div className="mx-auto max-w-5xl space-y-12">
          {/* Hero Header */}
          <section className="text-center space-y-4">
            <div className="mx-auto flex justify-center mb-4">
              <Image
                src="/assets/logo.png"
                alt="شعار منصة فولنثيوس"
                width={96}
                height={96}
                className="h-24 w-24 object-contain drop-shadow-sm"
                priority
              />
            </div>
            <h1 className="text-3xl md:text-5xl font-bold text-[#0F172A] tracking-tight">
              {about.heroTitle}
            </h1>
            {about.heroSubtitle && (
              <p className="text-sm md:text-base text-[#475569] max-w-2xl mx-auto leading-relaxed">
                {about.heroSubtitle}
              </p>
            )}
          </section>

          {/* Mission & Vision */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-7 shadow-xs space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="h-10 w-10 rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] flex items-center justify-center text-[#0D9488]">
                  <Target className="h-5 w-5" />
                </div>
                <h2 className="text-lg font-bold text-[#0F172A]">
                  {about.missionTitle}
                </h2>
              </div>
              <p className="text-sm text-[#475569] leading-relaxed whitespace-pre-wrap">
                {about.missionText}
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-7 shadow-xs space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="h-10 w-10 rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] flex items-center justify-center text-[#0D9488]">
                  <Eye className="h-5 w-5" />
                </div>
                <h2 className="text-lg font-bold text-[#0F172A]">
                  {about.visionTitle}
                </h2>
              </div>
              <p className="text-sm text-[#475569] leading-relaxed whitespace-pre-wrap">
                {about.visionText}
              </p>
            </div>
          </section>

          {/* Story / Overview */}
          <section className="bg-white rounded-3xl border border-[#E2E8F0] p-8 md:p-10 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="h-10 w-10 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#0D9488]">
                <BookOpen className="h-5 w-5" />
              </div>
              <h2 className="text-xl font-bold text-[#0F172A]">
                {about.storyTitle}
              </h2>
            </div>
            <p className="text-sm text-[#334155] leading-relaxed whitespace-pre-wrap">
              {about.storyText}
            </p>
            {settings?.aboutUs &&
              settings.aboutUs.trim() !== "" &&
              settings.aboutUs.trim() !== about.storyText.trim() && (
                <div className="pt-4 border-t border-[#E2E8F0] text-sm text-[#475569] leading-relaxed whitespace-pre-wrap">
                  {settings.aboutUs}
                </div>
              )}
          </section>

          {/* Core Pillars Grid */}
          {about.pillars.length > 0 && (
            <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {about.pillars.map((pillar, idx) => {
                const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
                return (
                  <div
                    key={`${pillar.title}-${idx}`}
                    className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-3"
                  >
                    <div className="p-2.5 rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488] w-fit">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-bold text-[#0F172A] text-base">
                      {pillar.title}
                    </h3>
                    <p className="text-xs text-[#475569] leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                );
              })}
            </section>
          )}
        </div>

        {/* Dynamic Partners & Sponsors Section (auto-hides when empty) */}
        <PartnersShowcase partners={partners} />

        {/* Calm Executive Light CTA Box */}
        <div className="mx-auto max-w-5xl">
          <section className="bg-white rounded-3xl border border-[#CCFBF1] p-8 md:p-12 text-center space-y-4 shadow-xs">
            <h2 className="text-2xl md:text-3xl font-bold text-[#0F172A] tracking-tight">
              {about.ctaTitle}
            </h2>
            {about.ctaSubtitle && (
              <p className="text-xs md:text-sm text-[#475569] max-w-lg mx-auto leading-relaxed">
                {about.ctaSubtitle}
              </p>
            )}
            <div className="pt-2">
              <Link
                href={ctaHref}
                prefetch={false}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0D9488] text-white text-xs font-bold hover:bg-[#0F766E] shadow-xs transition-colors"
              >
                <span>{about.ctaButtonText}</span>
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </div>
          </section>
        </div>
      </main>

      <PublicFooter footer={siteContent.footer} />
    </div>
  );
}
