import React, { Suspense } from "react";
import { unstable_cache } from "next/cache";
import Link from "next/link";
import {
  ShieldCheck,
  Award,
  Users,
  Building2,
  ArrowRight,
  Sparkles,
  ExternalLink,
  CheckCircle2,
  Lock,
  Clock,
  Briefcase,
  ChevronRight,
  Layers,
  HeartHandshake,
  UserCheck,
} from "lucide-react";
import { Hero } from "@/components/ui/animated-hero";
import { getLandingPageSettings } from "@/lib/actions/landing";
import { WelcomeOnboardingBanner } from "@/components/onboarding/welcome-banner";
import { prisma } from "@/lib/prisma";

export const revalidate = 120;

const teamSummarySelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  logoUrl: true,
  isVerified: true,
  category: {
    select: { id: true, name: true, slug: true },
  },
  _count: {
    select: {
      members: true,
      initiatives: true,
    },
  },
} as const;

const getCachedFeaturedTeams = unstable_cache(
  async () => {
    const verifiedTeams = await prisma.team.findMany({
      where: { isVerified: true },
      take: 6,
      select: teamSummarySelect,
      orderBy: { createdAt: "desc" },
    });

    if (verifiedTeams.length > 0) {
      return verifiedTeams;
    }

    return prisma.team.findMany({
      take: 6,
      select: teamSummarySelect,
      orderBy: { createdAt: "desc" },
    });
  },
  ["landing-featured-teams"],
  { revalidate: 120, tags: ["public-teams"] }
);

export default async function LandingPage() {
  const settingsRes = await getLandingPageSettings();
  const settings = settingsRes.data;

  // Fetch cached verified teams (or latest active teams as fallback)
  let displayTeams: any[] = [];
  try {
    displayTeams = await getCachedFeaturedTeams();
  } catch (err) {
    console.error("[LandingPage teams query error]", err);
    displayTeams = [];
  }

  return (
    <div className="flex flex-col min-h-screen">
      {/* ONBOARDING WELCOME BANNER (Triggers on ?welcome=true) */}
      <Suspense fallback={null}>
        <WelcomeOnboardingBanner />
      </Suspense>

      {/* ANIMATED ARABIC HERO SECTION */}
      <Hero
        customShortcutUrl={settings.customShortcutUrl || "https://pmthiq.online"}
        customShortcutText={settings.customShortcutText || "فريق بروميثيوس التطوعي"}
      />

      {/* ------------------------------------------------------------------ */}
      {/* ABOUT PLATFORM SECTION */}
      {/* ------------------------------------------------------------------ */}
      <section className="py-20 bg-white border-b border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-orange bg-orange-50 px-3 py-1 rounded-full border border-orange-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Trust & Accountability Engine</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-brand-navy">
              Why Organizations & Volunteers Rely on Voluntheus
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {settings.aboutPlatformText}
            </p>
          </div>

          {/* Pillars Grid */}
          <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-8 rounded-2xl bg-brand-bg border border-slate-200 space-y-4 hover:border-brand-navy/30 transition-all">
              <div className="h-12 w-12 rounded-xl bg-brand-navy text-white flex items-center justify-center shadow-md">
                <Clock className="h-6 w-6 text-brand-orange" />
              </div>
              <h3 className="text-lg font-bold text-brand-navy">Multi-Tier Approvals</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Volunteers log tasks with detailed deliverables, notes, and proof links. Team admins audit and formally approve verified hours before certification.
              </p>
            </div>

            <div className="p-8 rounded-2xl bg-brand-bg border border-slate-200 space-y-4 hover:border-brand-navy/30 transition-all">
              <div className="h-12 w-12 rounded-xl bg-brand-orange text-white flex items-center justify-center shadow-md">
                <ShieldCheck className="h-6 w-6 text-white" />
              </div>
              <h3 className="text-lg font-bold text-brand-navy">Dispute Resolution Protocol</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Volunteers can dispute uncredited or modified hours with formal claims. Coordinators review contextual notes and task discussions to reach fair resolutions.
              </p>
            </div>

            <div className="p-8 rounded-2xl bg-brand-bg border border-slate-200 space-y-4 hover:border-brand-navy/30 transition-all">
              <div className="h-12 w-12 rounded-xl bg-brand-navy-dark text-white flex items-center justify-center shadow-md">
                <Award className="h-6 w-6 text-brand-amber" />
              </div>
              <h3 className="text-lg font-bold text-brand-navy">Shareable Public Portfolios</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Volunteers control public visibility and get a verifiable web portfolio showcasing approved deliverables, verified hours, and endorsed skills.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* FOUNDERS & CORE TEAM SHOWCASE (Managed via CMS) */}
      {/* ------------------------------------------------------------------ */}
      {((settings.foundersJson && settings.foundersJson.length > 0) || settings.customShortcutUrl) && (
        <section className="py-20 bg-slate-50 border-b border-slate-200">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
            {settings.foundersJson && settings.foundersJson.length > 0 && (
              <>
                <div className="text-center max-w-3xl mx-auto space-y-3">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-navy bg-slate-200/80 px-3 py-1 rounded-full">
                    <HeartHandshake className="h-3.5 w-3.5 text-brand-orange" />
                    <span>The Movement Behind Voluntheus</span>
                  </div>
                  <h2 className="text-3xl font-black text-brand-navy tracking-tight">
                    Founding Team & Governance
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600">
                    Co-created by grassroots voluntary leadership and civic systems engineers.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
                  {settings.foundersJson.map((founder, idx) => (
                    <div
                      key={idx}
                      className="bg-white rounded-2xl border border-slate-200 p-8 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between space-y-6"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-navy text-white font-bold text-sm">
                            {founder.name ? founder.name.substring(0, 2).toUpperCase() : "VT"}
                          </div>
                          <span className="text-[11px] font-mono font-semibold bg-orange-50 text-brand-orange border border-orange-200 px-2.5 py-0.5 rounded-full">
                            {founder.role}
                          </span>
                        </div>

                        <h3 className="text-lg font-bold text-brand-dark">{founder.name}</h3>
                        <p className="text-xs text-slate-600 leading-relaxed">{founder.bio}</p>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                        <span className="flex items-center gap-1 font-medium text-brand-navy">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          Verified Leadership
                        </span>
                        <span className="font-mono text-[11px]">Voluntheus Genesis</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {/* Prominent Custom Shortcut Card */}
            {settings.customShortcutUrl && (
              <div className="max-w-4xl mx-auto mt-10">
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-navy via-brand-navy-dark to-brand-navy p-8 text-white border border-brand-orange/40 shadow-xl">
                  <div className="absolute -right-8 -bottom-8 w-48 h-48 bg-brand-orange/20 rounded-full blur-2xl pointer-events-none" />

                  <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                    <div className="space-y-2 max-w-xl">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-brand-orange/20 border border-brand-orange/40 text-brand-orange text-[11px] font-bold uppercase tracking-wider">
                        <Sparkles className="h-3 w-3" />
                        <span>Partner Network Portal</span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-black text-white">
                        Visit {settings.customShortcutText || "Official Partner Portal"}
                      </h3>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        Discover operational initiatives, relief campaigns, and community projects organized directly through verified network partners.
                      </p>
                    </div>

                    <a
                      href={settings.customShortcutUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-orange text-white text-xs font-bold hover:bg-brand-orange-hover shadow-md hover:shadow-brand-orange/30 transition-all hover:scale-105 active:scale-95"
                    >
                      <span>Open Official Site</span>
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* VERIFIED TEAMS DIRECTORY & JOIN SHOWCASE */}
      {/* ------------------------------------------------------------------ */}
      <section id="verified-teams" className="py-20 bg-slate-900 text-white border-b border-slate-800" dir="rtl">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-orange bg-brand-orange/10 border border-brand-orange/30 px-3 py-1 rounded-full">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>الفرق والمنظمات المعتمدة</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
              انضم إلى نخبة الفرق والمبادرات الموثقة
            </h2>
            <p className="text-sm text-slate-400">
              تصفح الفرق المعتمدة في الأسفل، وتعرف على مجالات نشاطهم وقدم طلب انضمامك للبدء في توثيق أثرك الميداني.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayTeams.map((team) => (
              <div
                key={team.id}
                className="bg-slate-950/80 rounded-2xl border border-slate-800 p-6 flex flex-col justify-between hover:border-brand-orange/50 transition-all hover:shadow-xl hover:shadow-black/40 group"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {team.logoUrl ? (
                        <img
                          src={team.logoUrl}
                          alt={team.name}
                          className="h-12 w-12 rounded-xl object-contain bg-white p-1 ring-1 ring-slate-700"
                        />
                      ) : (
                        <div className="h-12 w-12 rounded-xl bg-brand-navy border border-slate-700 flex items-center justify-center text-brand-orange font-bold text-sm">
                          <Building2 className="h-6 w-6" />
                        </div>
                      )}
                      <div>
                        <h3 className="text-base font-bold text-white group-hover:text-brand-orange transition-colors">
                          {team.name}
                        </h3>
                        <div className="flex items-center gap-2 mt-0.5">
                          {team.category && (
                            <span className="text-[10px] font-medium text-slate-400">
                              {team.category.name}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 font-semibold">
                            <ShieldCheck className="h-3 w-3" />
                            <span>معتمد</span>
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">
                    {team.description || "فريق تطوعي معتمد يعمل على تنظيم المبادرات المجتمعية وتوثيق ساعات العمل التطوعي."}
                  </p>

                  <div className="flex items-center gap-4 text-xs text-slate-400 pt-2 border-t border-slate-800/80">
                    <span className="flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-slate-500" />
                      <span>{team._count.members} عضو</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Layers className="h-3.5 w-3.5 text-slate-500" />
                      <span>{team._count.initiatives} مبادرة</span>
                    </span>
                  </div>
                </div>

                <div className="pt-5 mt-4 border-t border-slate-800/80 flex items-center gap-2">
                  <Link
                    href={`/apply/${team.slug}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold shadow-sm transition-all"
                  >
                    <span>تقديم طلب انضمام</span>
                    <ArrowRight className="h-3.5 w-3.5 rotate-180" />
                  </Link>
                  <Link
                    href={`/teams/${team.slug}`}
                    className="p-2.5 rounded-xl border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white transition-colors"
                    title="استعراض مساحة الفريق"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center pt-4">
            <Link
              href="/explore/teams"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-white text-xs font-bold border border-slate-700 transition-all hover:scale-105"
            >
              <span>استعراض كافة الفرق والمنظمات في الدليل العام</span>
              <ArrowRight className="h-4 w-4 rotate-180" />
            </Link>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* FINAL CALL TO ACTION */}
      {/* ------------------------------------------------------------------ */}
      <section className="py-20 bg-brand-navy text-white text-center">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-6">
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight">
            Ready to Verify Your Civic Impact?
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Whether you run a non-profit volunteer squad or want to build an undeniable public record of your voluntary service, Voluntheus is free and open to explore.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link
              href="/register"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-brand-orange text-white text-sm font-bold hover:bg-brand-orange-hover shadow-lg transition-all hover:scale-105 active:scale-95"
            >
              <span>Get Started Now</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl border border-slate-600 text-white text-sm font-semibold hover:bg-brand-navy-light transition-all"
            >
              <span>Sign In to Account</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
