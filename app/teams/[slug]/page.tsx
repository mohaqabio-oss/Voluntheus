import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Building2,
  CheckCircle2,
  Users,
  Calendar,
  ExternalLink,
  Globe,
  ArrowLeft,
  ShieldCheck,
  Layers,
  Briefcase,
  Sparkles,
  GraduationCap,
  Award,
} from "lucide-react";
import { getCachedPublicTeamBySlug } from "@/lib/server/public-cache";
import { getCachedSiteContent } from "@/lib/server/site-content-cache";
import { getTerminology } from "@/lib/terminology";
import { formatArabicMonthYear } from "@/lib/arabic-labels";
import { isAdminTeamRole } from "@/lib/team-permissions";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { TeamHubActions } from "@/components/collaboration/team-hub-actions";
import {
  PublicAdditionalShowcase,
  PublicContactStrip,
  PublicLinksPillBar,
} from "@/components/profile/public-showcase-sections";

export const revalidate = 300;

interface TeamPageProps {
  params: Promise<{ slug: string }>;
}

const INITIATIVE_STATUS_AR: Record<string, { label: string; style: string }> = {
  ACTIVE: {
    label: "نشط",
    style: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  },
  COMPLETED: {
    label: "مكتمل",
    style: "bg-[#F0FDFA] text-[#0D9488] border border-[#CCFBF1]",
  },
  DRAFT: {
    label: "قيد الإعداد",
    style: "bg-slate-100 text-[#475569] border border-[#E2E8F0]",
  },
  ARCHIVED: {
    label: "مؤرشف",
    style: "bg-slate-100 text-[#64748B] border border-[#E2E8F0]",
  },
};

export async function generateMetadata({
  params,
}: TeamPageProps): Promise<Metadata> {
  const { slug } = await params;
  const [team, siteContent] = await Promise.all([
    getCachedPublicTeamBySlug(slug),
    getCachedSiteContent(),
  ]);

  if (!team) {
    return {
      title: "ملف الفريق | فولنثيوس",
      description: "بوابة الأثر الموثق للفرق التطوعية والعلمية على منصة فولنثيوس.",
    };
  }

  const terms = getTerminology(team.teamType);
  const description =
    team.description ||
    `${team.name} — ${terms.typeBadge} على منصة فولنثيوس بإجمالي ${team.totalImpactHours.toFixed(1)} ${terms.hoursUnit} موثقة.`;

  return {
    title: `${team.name} | ${terms.typeBadge} — فولنثيوس`,
    description,
    alternates: {
      canonical: `/teams/${team.slug}`,
    },
    openGraph: {
      title: `${team.name} | ${terms.typeBadge}`,
      description,
      url: `/teams/${team.slug}`,
      type: "website",
    },
  };
}

export default async function PublicTeamHubPage({ params }: TeamPageProps) {
  const { slug } = await params;
  const [team, siteContent] = await Promise.all([
    getCachedPublicTeamBySlug(slug),
    getCachedSiteContent(),
  ]);

  if (!team) {
    notFound();
  }

  const terms = getTerminology(team.teamType);

  const leadershipMembers = (team.members || []).filter((m) => {
    const isTeamAdmin = isAdminTeamRole(m.role);
    const isMasterAdmin = m.user?.globalRole === "MASTER_ADMIN";
    const isLeadOrAdvisor =
      m.academicRole === "LEAD" || m.academicRole === "ADVISOR";
    const hasLeadershipTitle = Boolean(
      m.customTitle &&
        /قائد|مدير|مؤسس|رئيس|مشرف|عميد|منسق|leader|founder|director|admin|head|advisor|coordinator|president/i.test(
          m.customTitle
        )
    );
    return (
      isTeamAdmin || isMasterAdmin || isLeadOrAdvisor || hasLeadershipTitle
    );
  });

  const nonLeadershipTitledMembers = (team.members || []).filter(
    (m) =>
      m.customTitle &&
      !leadershipMembers.some((lm) => lm.id === m.id)
  );

  const accentColor = team.brandColor || "#0D9488";

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col justify-between text-start"
    >
      <PublicHeader />

      <main className="flex-1 py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-8">
          {/* Canonical Team Hero Card */}
          <section className="bg-white rounded-3xl border border-[#E2E8F0] shadow-xs overflow-hidden">
            <div className="h-2 w-full" style={{ backgroundColor: accentColor }} />
            <div className="p-6 sm:p-8 lg:p-10 space-y-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5 min-w-0">
                  {team.logoUrl ? (
                    <img
                      src={team.logoUrl}
                      alt={team.name}
                      className="h-20 w-20 shrink-0 rounded-2xl object-contain bg-white p-1.5 border border-[#E2E8F0] shadow-xs"
                    />
                  ) : (
                    <div
                      className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl text-white shadow-xs"
                      style={{ backgroundColor: accentColor }}
                    >
                      {terms.isScientific ? (
                        <GraduationCap className="h-10 w-10" />
                      ) : (
                        <Building2 className="h-10 w-10" />
                      )}
                    </div>
                  )}

                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-3 py-0.5 text-xs font-bold text-[#0D9488]">
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>{terms.typeBadge}</span>
                      </span>

                      {team.category?.name && (
                        <span className="inline-flex items-center rounded-full bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-0.5 text-xs font-semibold text-[#475569]">
                          {team.category.name}
                        </span>
                      )}

                      {team.isVerified && (
                        <span className="inline-flex items-center gap-1 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold px-2.5 py-0.5 rounded-full">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          <span>فريق معتمد</span>
                        </span>
                      )}

                      {team.isOfficiallyVerified && team.oversightEntity && (
                        <span className="inline-flex items-center gap-1.5 bg-[#F0FDFA] border border-[#0D9488]/40 text-[#0F766E] text-xs font-bold px-3 py-0.5 rounded-full">
                          <ShieldCheck className="h-3.5 w-3.5 text-[#0D9488]" />
                          <span>معتمد لدى {team.oversightEntity.name}</span>
                        </span>
                      )}

                      {team.governorate && (
                        <span className="inline-flex items-center rounded-full bg-[#F8FAFC] border border-[#E2E8F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#475569]">
                          المحافظة: {team.governorate}
                        </span>
                      )}
                    </div>

                    <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
                      {team.name}
                    </h1>

                    {team.website && (
                      <a
                        href={team.website}
                        target="_blank"
                        rel="noreferrer"
                        dir="ltr"
                        className="text-xs font-semibold text-[#0D9488] hover:underline inline-flex items-center gap-1.5"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        <span className="truncate max-w-[260px] sm:max-w-md">
                          {team.website}
                        </span>
                      </a>
                    )}

                    <PublicContactStrip publicContact={team.publicContact} />
                  </div>
                </div>

                {/* Live Impact KPIs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#F8FAFC] p-4 rounded-2xl border border-[#E2E8F0] text-center shrink-0">
                  <div className="px-2">
                    <span className="text-[11px] font-semibold text-[#475569] block">
                      {terms.impactHoursLabel}
                    </span>
                    <span className="text-xl font-black text-[#0D9488] tabular-nums">
                      {team.totalImpactHours.toFixed(1)}
                    </span>
                  </div>
                  <div className="px-2 border-s border-[#E2E8F0]">
                    <span className="text-[11px] font-semibold text-[#475569] block">
                      {terms.volunteers}
                    </span>
                    <span className="text-xl font-black text-[#0F172A] tabular-nums">
                      {team.members.length}
                    </span>
                  </div>
                  <div className="px-2 sm:border-s border-[#E2E8F0]">
                    <span className="text-[11px] font-semibold text-[#475569] block">
                      {terms.initiatives}
                    </span>
                    <span className="text-xl font-black text-[#0F172A] tabular-nums">
                      {team.initiatives.length}
                    </span>
                  </div>
                  <div className="px-2 border-s border-[#E2E8F0]">
                    <span className="text-[11px] font-semibold text-[#475569] block">
                      مهام مكتملة
                    </span>
                    <span className="text-xl font-black text-[#0F172A] tabular-nums">
                      {team.completedTasksCount}
                    </span>
                  </div>
                </div>
              </div>

              {/* Domain-Specific Highlights Strip */}
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2.5">
                <span className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5">
                  <Award className="h-4 w-4 text-[#0D9488]" />
                  <span>{terms.highlightsTitle}</span>
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {terms.highlights.map((highlight) => (
                    <div
                      key={highlight}
                      className="flex items-center gap-2 rounded-xl bg-white border border-[#E2E8F0] px-3 py-2 text-xs font-medium text-[#0F172A]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#0D9488] shrink-0" />
                      <span>{highlight}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Mission Description */}
              {team.description && (
                <div className="pt-4 border-t border-[#E2E8F0]">
                  <h2 className="text-xs font-bold text-[#475569] mb-1.5">
                    رسالة وأهداف الفريق
                  </h2>
                  <p className="text-sm text-[#0F172A] leading-relaxed max-w-4xl whitespace-pre-wrap">
                    {team.description}
                  </p>
                </div>
              )}

              {/* External Links Bar (Max 7) */}
              <PublicLinksPillBar links={team.profileLinks} />

              {/* Collaboration & Proposal Action Bar (Client Island) */}
              <div className="pt-4 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <span className="text-xs text-[#475569] font-medium">
                  فرص الشراكة والتعاون المؤسسي وتقديم المقترحات
                </span>
                <TeamHubActions
                  targetTeam={{
                    id: team.id,
                    slug: team.slug,
                    name: team.name,
                    logoUrl: team.logoUrl,
                  }}
                />
              </div>
            </div>
          </section>

          {/* Leadership & Supervision Section */}
          {leadershipMembers.length > 0 && (
            <section className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488] text-xs font-bold mb-1.5">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>الهيكل القيادي والإشرافي</span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold text-[#0F172A]">
                    قيادة الفريق والإشراف المعتمد
                  </h2>
                </div>
                <span className="text-xs font-semibold text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-1 rounded-full self-start sm:self-auto tabular-nums">
                  {leadershipMembers.length} قيادي معتمد
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {leadershipMembers.map((m) => {
                  const roleTitle =
                    m.customTitle ||
                    (m.role === "TEAM_OWNER"
                      ? "مالك ومؤسس الفريق"
                      : m.academicRole === "ADVISOR"
                      ? "المشرف الأكاديمي والعلمي"
                      : m.academicRole === "LEAD"
                      ? "قائد المسار البحثي"
                      : m.role === "TEAM_ADMIN"
                      ? "مشرف وإداري الفريق"
                      : "عضو قيادي");

                  return (
                    <div
                      key={m.id}
                      className="p-5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-3"
                    >
                      <div className="flex items-center gap-3">
                        {m.user?.avatarUrl ? (
                          <img
                            src={m.user.avatarUrl}
                            alt={m.user.name || "قيادي"}
                            className="h-12 w-12 rounded-xl object-cover border border-[#E2E8F0] bg-white shrink-0"
                          />
                        ) : (
                          <div className="h-12 w-12 rounded-xl bg-[#0D9488] text-white flex items-center justify-center font-bold text-sm shrink-0">
                            {(m.user?.name || "ق").trim().charAt(0)}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-bold text-[#0F172A] truncate">
                            {m.user?.name || "عضو قيادي"}
                          </h3>
                          <span className="inline-block text-[11px] font-semibold text-[#0D9488] bg-[#F0FDFA] border border-[#CCFBF1] px-2 py-0.5 rounded-md mt-0.5 truncate max-w-full">
                            {roleTitle}
                          </span>
                        </div>
                      </div>

                      {m.department?.name && (
                        <div className="flex items-center gap-1.5 text-xs text-[#475569] pt-2 border-t border-[#E2E8F0]">
                          <Layers className="h-3.5 w-3.5 text-[#0D9488] shrink-0" />
                          <span className="truncate">{m.department.name}</span>
                        </div>
                      )}

                      <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#475569]">
                        <span>الساعات المعتمدة</span>
                        <span className="font-bold text-[#0F172A] tabular-nums">
                          {(m.user?.totalVerifiedHours || 0).toFixed(1)} س
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {nonLeadershipTitledMembers.length > 0 && (
                <div className="pt-4 border-t border-[#E2E8F0] space-y-2.5">
                  <h3 className="text-xs font-bold text-[#475569]">
                    أعضاء ومسميات متخصصة
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {nonLeadershipTitledMembers.map((m) => (
                      <div
                        key={m.id}
                        className="inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs"
                      >
                        <span className="font-bold text-[#0F172A]">
                          {m.user?.name || "عضو"}
                        </span>
                        <span className="rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-2 py-0.5 text-[11px] font-semibold text-[#0D9488]">
                          {m.customTitle}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Verified Per-Team Monthly Winners */}
          {team.monthlyAwards && team.monthlyAwards.length > 0 && (
            <section className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold mb-1.5">
                    <Award className="h-3.5 w-3.5 text-amber-600" />
                    <span>تتويج معتمد عبر فولنثيوس</span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold text-[#0F172A]">
                    سجل أبطال الشهر ({terms.memberOfMonthTitle})
                  </h2>
                </div>
                <span className="text-xs font-semibold text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-1 rounded-full self-start sm:self-auto tabular-nums">
                  {team.monthlyAwards.length} تكريم شهري
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {team.monthlyAwards.map((award) => {
                  const memberCustomTitle =
                    team.members.find((m) => m.user?.id === award.user.id)
                      ?.customTitle || null;
                  return (
                    <article
                      key={award.id}
                      className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                          <Award className="h-3.5 w-3.5 text-amber-600" />
                          <span>
                            {formatArabicMonthYear(award.month, award.year)}
                          </span>
                        </span>
                        <span className="text-[11px] font-bold text-[#0D9488] tabular-nums">
                          {award.pointsEarned} نقطة
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        {award.user.avatarUrl ? (
                          <img
                            src={award.user.avatarUrl}
                            alt={award.user.name || terms.memberOfMonthTitle}
                            className="h-11 w-11 rounded-xl object-cover border border-[#E2E8F0] bg-white shrink-0"
                          />
                        ) : (
                          <div className="h-11 w-11 rounded-xl bg-amber-500 text-white font-bold text-sm flex items-center justify-center shrink-0">
                            {(award.user.name || "م").trim().charAt(0)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-[#0F172A] truncate">
                            {award.user.name || "عضو متميز"}
                          </h3>
                          {memberCustomTitle && (
                            <span className="inline-block rounded-full bg-white border border-[#E2E8F0] px-2 py-0.5 text-[10px] font-semibold text-[#0D9488] mt-0.5">
                              {memberCustomTitle}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#475569] tabular-nums">
                        <span>{award.hoursEarned.toFixed(1)} ساعة معتمدة</span>
                        {award.user.portfolioSlug && (
                          <Link
                            href={`/p/${award.user.portfolioSlug}`}
                            className="font-bold text-[#0D9488] hover:underline inline-flex items-center gap-1"
                          >
                            <span>عرض الجواز</span>
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* Projects / Scientific Outputs Portfolio */}
          <section className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488] text-xs font-bold mb-1.5">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>شهادات وساعات موثّقة عبر فولنثيوس</span>
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-[#0F172A]">
                  {terms.projectsSectionTitle}
                </h2>
                <p className="text-xs text-[#475569] mt-0.5">
                  {terms.projectsSectionSubtitle}
                </p>
              </div>
              <span className="text-xs font-semibold text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-1 rounded-full self-start sm:self-auto tabular-nums">
                {team.projects.length} {terms.projectUnit}
              </span>
            </div>

            {team.projects.length === 0 ? (
              <div className="p-10 text-center rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] text-xs text-[#64748B]">
                لم تُنشر مشاريع أو مخرجات موثقة بعد.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {team.projects.map((proj) => (
                  <article
                    key={proj.id}
                    className="p-5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#0D9488]/40 transition-colors flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-base font-bold text-[#0F172A] leading-snug">
                          {proj.title}
                        </h3>
                        {proj.createdAt && (
                          <span className="text-[11px] font-semibold text-[#475569] bg-white border border-[#E2E8F0] px-2.5 py-0.5 rounded-lg shrink-0">
                            {new Date(proj.createdAt).toLocaleDateString(
                              "ar-EG",
                              {
                                year: "numeric",
                                month: "short",
                              }
                            )}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#475569] leading-relaxed whitespace-pre-wrap">
                        {proj.description}
                      </p>
                    </div>

                    {proj.links.length > 0 && (
                      <div className="pt-3 border-t border-[#E2E8F0] space-y-1.5">
                        <span className="text-[11px] font-semibold text-[#475569] block">
                          روابط التوثيق والمخرجات:
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {proj.links.map((link, idx) => {
                            let hostname = link;
                            try {
                              hostname = new URL(link).hostname.replace(
                                /^www\./,
                                ""
                              );
                            } catch {}
                            return (
                              <a
                                key={idx}
                                href={
                                  link.startsWith("http")
                                    ? link
                                    : `https://${link}`
                                }
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white hover:border-[#0D9488] text-[#0D9488] text-xs font-semibold border border-[#E2E8F0] transition-colors"
                              >
                                <ExternalLink className="h-3 w-3 shrink-0" />
                                <span className="truncate max-w-[180px]">
                                  {hostname || "عرض الرابط"}
                                </span>
                              </a>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Initiatives & Join Application Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Active Initiatives (2 cols) */}
            <section className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                <div>
                  <h2 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-[#0D9488]" />
                    <span>{terms.initiativesSectionTitle}</span>
                  </h2>
                  <p className="text-xs text-[#475569] mt-0.5">
                    {terms.initiativesSectionSubtitle}
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#475569] tabular-nums shrink-0">
                  {team.initiatives.length} مدرج
                </span>
              </div>

              {team.initiatives.length === 0 ? (
                <div className="bg-white rounded-2xl border border-dashed border-[#CBD5E1] p-10 text-center text-xs text-[#64748B]">
                  لا توجد برامج أو مبادرات عامة مدرجة حالياً.
                </div>
              ) : (
                <div className="space-y-3">
                  {team.initiatives.map((init) => {
                    const statusBadge =
                      INITIATIVE_STATUS_AR[init.status] ||
                      INITIATIVE_STATUS_AR.ACTIVE;
                    return (
                      <div
                        key={init.id}
                        className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xs space-y-2 hover:border-[#0D9488]/40 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${statusBadge.style}`}
                          >
                            {statusBadge.label}
                          </span>
                          <span className="text-xs font-semibold text-[#475569] tabular-nums">
                            {init._count?.tasks || 0} مهام ومخرجات
                          </span>
                        </div>
                        <h3 className="font-bold text-[#0F172A] text-base">
                          {init.title}
                        </h3>
                        {init.description && (
                          <p className="text-xs text-[#475569] line-clamp-2 leading-relaxed">
                            {init.description}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Join CTA Card (1 col — Calm Executive Light) */}
            <aside className="space-y-4">
              <div className="bg-white border border-[#E2E8F0] rounded-3xl p-6 shadow-xs space-y-5">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488] text-xs font-bold">
                    <Users className="h-3.5 w-3.5" />
                    <span>{terms.joinCtaBadge}</span>
                  </div>
                  <h3 className="text-xl font-bold text-[#0F172A]">
                    {terms.joinCtaTitle}
                  </h3>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    {terms.joinCtaSubtitle}
                  </p>
                </div>

                <div className="space-y-2.5 py-4 border-y border-[#E2E8F0] text-xs text-[#0F172A]">
                  {terms.joinBenefits.map((benefit) => (
                    <div key={benefit} className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#0D9488] shrink-0 mt-0.5" />
                      <span>{benefit}</span>
                    </div>
                  ))}
                </div>

                <div>
                  <Link
                    href={`/apply/${team.slug}`}
                    className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white font-bold text-sm shadow-xs transition-colors"
                  >
                    <span>تقديم طلب انضمام</span>
                    <ArrowLeft className="h-4 w-4" />
                  </Link>
                  <p className="text-[11px] text-[#475569] text-center mt-2.5 font-medium">
                    {team.isOpenForApplications
                      ? "باب الانضمام مفتوح حالياً"
                      : "يتم استقبال الطلبات ودراستها دورياً"}
                  </p>
                </div>
              </div>
            </aside>
          </div>

          {/* Self-Added Team Certificates, Awards & Community Participation */}
          <PublicAdditionalShowcase entries={team.profileEntries} />
        </div>
      </main>

      <PublicFooter footer={siteContent.footer} />
    </div>
  );
}
