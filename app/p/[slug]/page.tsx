import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Award,
  CheckCircle2,
  Clock,
  ExternalLink,
  Building2,
  Trophy,
  Flame,
  Zap,
  ShieldCheck,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getCachedPublicPortfolioBySlug } from "@/lib/server/public-cache";
import { getCachedSiteContent } from "@/lib/server/site-content-cache";
import { getTerminology } from "@/lib/terminology";
import { formatArabicMonthYear } from "@/lib/arabic-labels";
import { isAdminTeamRole } from "@/lib/team-permissions";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { CertificateTriggerButton } from "./certificate-trigger";
import { PassportTriggerButton } from "@/components/portfolio/passport-trigger";
import { PrintCertificateButton } from "@/components/portfolio/print-certificate-button";
import {
  PublicAdditionalShowcase,
  PublicContactStrip,
  PublicLinksPillBar,
} from "@/components/profile/public-showcase-sections";

interface PortfolioPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PortfolioPageProps): Promise<Metadata> {
  const { slug } = await params;
  const [user, siteContent] = await Promise.all([
    getCachedPublicPortfolioBySlug(slug),
    getCachedSiteContent(),
  ]);

  if (!user) {
    return {
      title: "جواز الأثر الموثق | فولنثيوس",
      description: "السجل العام للساعات المعتمدة والمهام الموثقة على منصة فولنثيوس.",
    };
  }

  const primaryTeamType =
    user.memberships?.[0]?.team?.teamType ||
    user.activeCertificate?.team?.teamType;
  const terms = getTerminology(primaryTeamType);

  return {
    title: `${user.name || terms.volunteerWithDef} | ${terms.passportTitle} — فولنثيوس`,
    description:
      user.bio ||
      `${user.totalVerifiedHours.toFixed(1)} ${terms.hoursUnit} موثقة على منصة فولنثيوس.`,
    alternates: {
      canonical: `/p/${user.portfolioSlug}`,
    },
    openGraph: {
      title: `${user.name || terms.volunteerWithDef} | ${terms.passportTitle}`,
      description: `${user.totalVerifiedHours.toFixed(1)} ${terms.hoursUnit} موثقة عبر منصة فولنثيوس.`,
      type: "profile",
    },
  };
}

export default async function PublicPortfolioPage({
  params,
}: PortfolioPageProps) {
  const { slug } = await params;
  const [user, siteContent] = await Promise.all([
    getCachedPublicPortfolioBySlug(slug),
    getCachedSiteContent(),
  ]);

  if (!user) {
    notFound();
  }

  const primaryTeamType =
    user.memberships?.[0]?.team?.teamType ||
    user.activeCertificate?.team?.teamType;
  const terms = getTerminology(primaryTeamType);

  const session = await getServerSession(authOptions);
  const isSelf = session?.user?.id === user.id;
  const isMasterAdmin = session?.user?.globalRole === "MASTER_ADMIN";
  const isTeamAdmin =
    isAdminTeamRole(session?.user?.activeTeamRole) ||
    Boolean(session?.user?.memberships?.some((m: any) => isAdminTeamRole(m.role)));
  const canExportPassport = Boolean(
    session?.user && (isSelf || isMasterAdmin || isTeamAdmin)
  );

  const appOrigin =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "") ||
    "https://voluntheus.pmthiq.online";
  const verifyTargetUrl = user.activeCertificate?.uniqueVerifyCode
    ? `${appOrigin}/verify/${user.activeCertificate.uniqueVerifyCode}`
    : `${appOrigin}/p/${user.portfolioSlug}`;

  const skills = Array.isArray(user.skills) ? (user.skills as string[]) : [];

  let parsedBadges: Array<{
    id: string;
    name: string;
    nameAr?: string;
    description?: string;
    awardedAt?: string;
  }> = [];
  if (user.badges) {
    try {
      parsedBadges = JSON.parse(user.badges);
    } catch {}
  }

  const monthCount = user.memberOfMonthCount || 0;
  if (monthCount > 0 && !parsedBadges.some((b) => b.id === "member_of_month")) {
    parsedBadges.unshift({
      id: "member_of_month",
      name: terms.memberOfMonthTitle,
      nameAr: `${terms.memberOfMonthTitle} ×${monthCount}`,
      description: `حاز على لقب ${terms.memberOfMonthTitle} ${monthCount} مرة نظير التميز والأثر الموثق.`,
    });
  }

  const timely = user.timelySubmissions || 0;
  if (timely >= 3 && !parsedBadges.some((b) => b.id === "punctual")) {
    parsedBadges.push({
      id: "punctual",
      name: "دقة المواعيد",
      nameAr: "دقة المواعيد",
      description: `أنجز وسلّم ${timely} مهام في موعدها المحدد دون تأخير.`,
    });
  }

  const streak = user.currentStreak || 0;
  if (streak >= 3 && !parsedBadges.some((b) => b.id === "streak")) {
    parsedBadges.push({
      id: "streak",
      name: "سلسلة الإنجاز",
      nameAr: `سلسلة الإنجاز (${streak})`,
      description: `حقق سلسلة متواصلة من إنجاز ${streak} مهام متتالية بنجاح.`,
    });
  }

  const speed = user.fastestCompletionTime;
  if (speed && speed < 180 && !parsedBadges.some((b) => b.id === "speed")) {
    parsedBadges.push({
      id: "speed",
      name: "الأسرع إنجازاً",
      nameAr: "الأسرع إنجازاً",
      description: `أتم مهمة معتمدة في غضون ${speed} دقيقة فقط بأعلى جودة.`,
    });
  }

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col justify-between text-start print:bg-white"
    >
      <div className="print:hidden">
        <PublicHeader />
      </div>

      <main className="flex-1 py-6 sm:py-10 px-4 sm:px-6 lg:px-8 print:p-0">
        <div className="mx-auto max-w-5xl space-y-6 sm:space-y-8">
          {/* Passport Hero Card (Mobile-First + Print-Ready) */}
          <section className="bg-white rounded-3xl border border-[#E2E8F0] shadow-xs overflow-hidden print:shadow-none print:rounded-xl">
            <div className="h-2 w-full bg-[#0D9488]" />
            <div className="p-5 sm:p-8 space-y-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                {/* Identity */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 min-w-0">
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.name || terms.volunteerWithDef}
                      className="h-20 w-20 shrink-0 rounded-2xl object-cover border-2 border-[#CCFBF1] shadow-xs bg-white"
                    />
                  ) : (
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-[#0D9488] text-white text-2xl font-bold shadow-xs">
                      {(user.name || "م").trim().charAt(0)}
                    </div>
                  )}

                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-2.5 py-0.5 text-[11px] font-bold text-[#0D9488]">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>{terms.passportTitle}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        <span>سجل موثّق</span>
                      </span>
                    </div>

                    <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight break-words">
                      {user.name || terms.volunteerWithDef}
                    </h1>

                    <p className="text-xs sm:text-sm font-medium text-[#0D9488]">
                      {user.headline || terms.passportSubtitle}
                    </p>

                    <p className="text-[11px] text-[#475569]">
                      عضو منذ {new Date(user.createdAt).getFullYear()} • الرمز
                      المرجعي:{" "}
                      <span className="font-semibold text-[#0F172A]" dir="ltr">
                        {user.certificateSerial}
                      </span>
                    </p>
                    <PublicContactStrip
                      publicContact={user.publicContact}
                      fallbackEmail={user.contactEmail}
                    />
                    {user.memberships &&
                      user.memberships.some((m) => m.customTitle) && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {user.memberships
                            .filter((m) => m.customTitle)
                            .map((m) => (
                              <Link
                                key={m.id}
                                href={`/teams/${m.team.slug}`}
                                className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-2.5 py-0.5 text-[11px] font-bold text-[#0D9488] hover:border-[#0D9488]"
                              >
                                <span>{m.customTitle}</span>
                                <span className="text-[#475569] font-medium">
                                  • {m.team.name}
                                </span>
                              </Link>
                            ))}
                        </div>
                      )}
                  </div>
                </div>

                {/* KPIs + QR Code */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                  <div className="grid grid-cols-2 gap-3 flex-1 sm:flex-none">
                    <div className="bg-[#F8FAFC] p-3.5 rounded-2xl border border-[#E2E8F0] text-center min-w-[120px]">
                      <span className="text-[11px] font-semibold text-[#475569] block">
                        {terms.hoursLabel}
                      </span>
                      <span className="text-2xl font-black text-[#0D9488] tabular-nums block mt-0.5">
                        {user.totalVerifiedHours.toFixed(1)}
                      </span>
                      <span className="text-[10px] text-[#64748B]">
                        {terms.hoursUnit}
                      </span>
                    </div>

                    <div className="bg-[#F8FAFC] p-3.5 rounded-2xl border border-[#E2E8F0] text-center min-w-[120px]">
                      <span className="text-[11px] font-semibold text-[#475569] block">
                        نقاط الخبرة
                      </span>
                      <span className="text-2xl font-black text-[#0F172A] tabular-nums block mt-0.5">
                        {user.xp ?? 0}
                      </span>
                      <span className="text-[10px] text-[#64748B]">
                        نقطة كفاءة
                      </span>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center justify-between sm:justify-center gap-3 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                    <div className="p-1.5 bg-white rounded-xl border border-[#E2E8F0] shrink-0">
                      <QRCodeSVG
                        value={verifyTargetUrl}
                        size={72}
                        level="M"
                        includeMargin={false}
                      />
                    </div>
                    <div className="text-start sm:text-center">
                      <span className="text-[10px] font-bold text-[#0F172A] block">
                        تحقق رقمي فوري
                      </span>
                      {user.activeCertificate?.uniqueVerifyCode && (
                        <Link
                          href={`/verify/${user.activeCertificate.uniqueVerifyCode}`}
                          className="text-[10px] font-semibold text-[#0D9488] hover:underline print:hidden"
                        >
                          صفحة التحقق
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* External Links Bar (Max 7) */}
              <PublicLinksPillBar links={user.profileLinks} />

              {/* Action Buttons (Hidden on Print) */}
              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 pt-4 border-t border-[#E2E8F0] print:hidden">
                {canExportPassport && <PassportTriggerButton user={user} />}
                <CertificateTriggerButton
                  volunteerName={user.name || terms.volunteerWithDef}
                  totalHours={user.totalVerifiedHours}
                  serialNumber={
                    user.activeCertificate?.uniqueVerifyCode ||
                    user.certificateSerial
                  }
                  uniqueVerifyCode={user.activeCertificate?.uniqueVerifyCode}
                  verificationHash={user.verificationHash}
                  issuedAt={user.activeCertificate?.issueDate || user.createdAt}
                  teamName={user.activeCertificate?.team?.name}
                  teamLogoUrl={user.activeCertificate?.team?.logoUrl}
                  signatureUrl={user.activeCertificate?.team?.signatureUrl}
                  brandColor={user.activeCertificate?.team?.brandColor}
                  title={user.activeCertificate?.title}
                />
                <PrintCertificateButton label="طباعة الجواز" />
              </div>

              {/* Bio & Skills */}
              {user.bio && (
                <div className="pt-4 border-t border-[#E2E8F0]">
                  <h2 className="text-xs font-bold text-[#475569] mb-1.5">
                    نبذة تعريفية
                  </h2>
                  <p className="text-sm text-[#0F172A] leading-relaxed whitespace-pre-wrap">
                    {user.bio}
                  </p>
                </div>
              )}

              {skills.length > 0 && (
                <div className="pt-4 border-t border-[#E2E8F0]">
                  <h2 className="text-xs font-bold text-[#475569] mb-2.5">
                    المهارات والكفاءات الموثقة
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {skills.map((skill) => (
                      <span
                        key={skill}
                        className="px-3 py-1 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-semibold text-[#0F172A]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Achievements & Badges */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3">
              <div>
                <h2 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-amber-500" />
                  <span>الإنجازات والأوسمة المعتمدة</span>
                </h2>
                <p className="text-xs text-[#475569] mt-0.5">
                  سجل التكريمات والأوسمة الممنوحة بناءً على الأداء الموثق
                </p>
              </div>
              {monthCount > 0 && (
                <span className="text-xs font-bold bg-amber-50 border border-amber-200 text-amber-800 px-3 py-1 rounded-full inline-flex items-center gap-1.5">
                  <Trophy className="h-3.5 w-3.5 text-amber-600" />
                  <span>
                    {terms.memberOfMonthTitle} ×{monthCount}
                  </span>
                </span>
              )}
            </div>

            {parsedBadges.length === 0 &&
            (!user.monthlyAwards || user.monthlyAwards.length === 0) ? (
              <div className="bg-white rounded-2xl border border-dashed border-[#CBD5E1] p-8 text-center text-xs text-[#64748B]">
                لا توجد أوسمة شرفية مسجلة حتى الآن.
              </div>
            ) : (
              <div className="space-y-4">
                {user.monthlyAwards && user.monthlyAwards.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {user.monthlyAwards.map((award) => {
                      const awardTerms = getTerminology(award.team.teamType);
                      return (
                        <Link
                          key={award.id}
                          href={`/teams/${award.team.slug}`}
                          className="bg-white rounded-2xl border border-amber-200 p-4 shadow-xs flex items-start gap-3 hover:border-amber-400 transition-colors"
                        >
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 border border-amber-200">
                            <Trophy className="h-5 w-5 text-amber-600" />
                          </div>
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                {formatArabicMonthYear(award.month, award.year)}
                              </span>
                            </div>
                            <h3 className="font-bold text-[#0F172A] text-sm truncate">
                              {awardTerms.memberOfMonthTitle} — {award.team.name}
                            </h3>
                            <p className="text-xs text-[#475569] tabular-nums">
                              {award.pointsEarned} نقطة •{" "}
                              {award.hoursEarned.toFixed(1)} ساعة معتمدة
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}

                {parsedBadges.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {parsedBadges.map((badge, idx) => {
                      const icon =
                        badge.id === "member_of_month" ? (
                          <Trophy className="h-5 w-5 text-amber-600" />
                        ) : badge.id === "punctual" ? (
                          <Clock className="h-5 w-5 text-sky-600" />
                        ) : badge.id === "streak" ? (
                          <Flame className="h-5 w-5 text-[#0D9488]" />
                        ) : badge.id === "speed" ? (
                          <Zap className="h-5 w-5 text-amber-600" />
                        ) : (
                          <Award className="h-5 w-5 text-[#0D9488]" />
                        );

                      return (
                        <div
                          key={badge.id || idx}
                          className="bg-white rounded-2xl border border-[#E2E8F0] p-4 shadow-xs flex items-start gap-3"
                        >
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F0FDFA] border border-[#CCFBF1]">
                            {icon}
                          </div>
                          <div className="min-w-0 space-y-1">
                            <h3 className="font-bold text-[#0F172A] text-sm truncate">
                              {badge.nameAr || badge.name}
                            </h3>
                            <p className="text-xs text-[#475569] leading-relaxed line-clamp-2">
                              {badge.description ||
                                "وسام تميز وتكريم موثق على منصة فولنثيوس."}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Verified Completed Deliverables */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-3 py-0.5 text-[11px] font-bold text-[#0D9488]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>شهادات وساعات موثّقة عبر فولنثيوس</span>
                </div>
                <h2 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
                  <Award className="h-5 w-5 text-[#0D9488]" />
                  <span>سجل المهام والمخرجات الموثقة</span>
                </h2>
                <p className="text-xs text-[#475569] mt-0.5">
                  مهام ومشاريع تمت مراجعتها واعتمادها رسمياً من قادة الفرق
                </p>
              </div>
              <span className="text-xs font-bold bg-white border border-[#E2E8F0] px-3 py-1 rounded-full text-[#0F172A] tabular-nums">
                {user.taskSubmissions.length} إنجاز موثق
              </span>
            </div>

            {user.taskSubmissions.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-[#CBD5E1] p-10 text-center text-xs text-[#64748B]">
                لا توجد مهام منشورة للعرض العام بعد.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {user.taskSubmissions.map((sub) => {
                  const proofLinks = Array.isArray(sub.links)
                    ? (sub.links as string[])
                    : [];
                  const teamObj = sub.task.parentInitiative?.team;
                  return (
                    <article
                      key={sub.id}
                      className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xs flex flex-col justify-between space-y-3"
                    >
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {teamObj?.slug ? (
                            <Link
                              href={`/teams/${teamObj.slug}`}
                              className="text-xs font-bold text-[#0D9488] hover:underline inline-flex items-center gap-1"
                            >
                              <Building2 className="h-3.5 w-3.5" />
                              <span>{teamObj.name}</span>
                            </Link>
                          ) : (
                            <span className="text-xs font-bold text-[#475569]">
                              فريق معتمد
                            </span>
                          )}
                          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full tabular-nums">
                            +{sub.approvedHours ?? sub.submittedHours} س
                          </span>
                        </div>

                        <h3 className="font-bold text-[#0F172A] text-sm sm:text-base">
                          {sub.task.title}
                        </h3>
                        {(sub.notes || sub.task.description) && (
                          <p className="text-xs text-[#475569] line-clamp-2 leading-relaxed">
                            {sub.notes || sub.task.description}
                          </p>
                        )}
                      </div>

                      <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-[11px] text-[#475569]">
                        <span>
                          تاريخ الاعتماد:{" "}
                          {new Date(
                            sub.reviewedAt || sub.createdAt
                          ).toLocaleDateString("ar-EG", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </span>

                        {proofLinks.length > 0 && (
                          <a
                            href={proofLinks[0]}
                            target="_blank"
                            rel="noreferrer"
                            className="font-bold text-[#0D9488] hover:underline inline-flex items-center gap-1 print:hidden"
                          >
                            <span>معاينة الإثبات</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Self-Added Certificates, Competitions & Volunteering */}
          <PublicAdditionalShowcase entries={user.profileEntries} />
        </div>
      </main>

      <div className="print:hidden">
        <PublicFooter footer={siteContent.footer} />
      </div>
    </div>
  );
}
