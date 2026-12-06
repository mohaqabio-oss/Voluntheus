import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Building2, GraduationCap, HeartHandshake, Users, Globe } from "lucide-react";
import { getPublicTeamApplyData } from "@/lib/actions/applications";
import { ApplyForm } from "./apply-form";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";

interface ApplyPageProps {
  params: Promise<{ teamSlug: string }>;
}

export async function generateMetadata({ params }: ApplyPageProps): Promise<Metadata> {
  const { teamSlug } = await params;
  const res = await getPublicTeamApplyData(teamSlug);

  if (!res.success || !res.data) {
    return {
      title: "تقديم طلب انضمام | Voluntheus",
      description: "استمارة الانضمام إلى الفريق عبر منصة فولنثيوس.",
    };
  }

  const team = res.data.team;
  return {
    title: `طلب انضمام إلى ${team.name} | Voluntheus`,
    description: team.description || `انضم إلى فريق ${team.name} وساهم في مبادراته الميدانية والعلمية.`,
  };
}

export default async function TeamApplyPage({ params }: ApplyPageProps) {
  const { teamSlug } = await params;
  const res = await getPublicTeamApplyData(teamSlug);

  if (!res.success || !res.data) {
    notFound();
  }

  const { team, questions } = res.data;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900" dir="rtl">
      <PublicHeader />

      <main className="flex-1 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto space-y-8">
          {/* Team Profile Banner */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row items-center gap-6 text-center sm:text-start">
            {team.logoUrl ? (
              <img
                src={team.logoUrl}
                alt={team.name}
                className="h-24 w-24 rounded-2xl object-cover ring-2 ring-brand-orange/20 shadow-xs shrink-0"
              />
            ) : (
              <div className="h-24 w-24 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 font-bold shrink-0">
                {team.teamType === "ACADEMIC" ? (
                  <GraduationCap className="h-10 w-10 text-brand-navy" />
                ) : (
                  <Building2 className="h-10 w-10 text-brand-navy" />
                )}
              </div>
            )}

            <div className="space-y-2 flex-1 min-w-0">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-orange-50 text-brand-orange border border-orange-200">
                  {team.teamType === "ACADEMIC" ? (
                    <>
                      <GraduationCap className="h-3.5 w-3.5" />
                      <span>فريق أكاديمي وبحثي</span>
                    </>
                  ) : (
                    <>
                      <HeartHandshake className="h-3.5 w-3.5" />
                      <span>مؤسسة / فريق عمل تطوعي</span>
                    </>
                  )}
                </span>

                {team.isOpenForApplications ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    باب الانضمام مفتوح
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                    مغلق مؤقتاً
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-brand-navy tracking-tight">
                {team.name}
              </h1>

              {team.description && (
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-2xl line-clamp-3">
                  {team.description}
                </p>
              )}

              {team.website && (
                <div className="pt-1">
                  <a
                    href={team.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-brand-navy hover:text-brand-orange font-medium"
                  >
                    <Globe className="h-3 w-3" />
                    <span>{team.website.replace(/^https?:\/\//, "")}</span>
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Application Form Component */}
          <ApplyForm team={team} questions={questions} />
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
