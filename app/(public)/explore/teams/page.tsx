import React from "react";
import { Building2, Sparkles } from "lucide-react";
import { getPublicTeams } from "@/lib/actions/public-directory";
import { getTeamCategories } from "@/lib/actions/categories";
import { TeamsDirectoryClient } from "./teams-directory-client";

export const dynamic = "force-dynamic";

export default async function ExploreTeamsPage() {
  const [teamsRes, categoriesRes] = await Promise.all([
    getPublicTeams(),
    getTeamCategories(),
  ]);

  const teams = teamsRes.data || [];
  const categories = categoriesRes.data || [];

  return (
    <div className="py-12 bg-brand-bg min-h-screen">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Page Header */}
        <div className="border-b border-slate-200 pb-8 space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-orange/30 bg-orange-50 px-3.5 py-1 text-xs font-bold text-brand-orange">
            <Building2 className="h-3.5 w-3.5" />
            <span>Public Organizations Directory</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-black text-brand-navy tracking-tight">
            Explore Verified Voluntary Teams
          </h1>

          <p className="text-sm text-brand-muted max-w-3xl leading-relaxed">
            Discover community initiatives, humanitarian organizations, and crisis response units mobilizing voluntary power across the Voluntheus network.
          </p>
        </div>

        {/* Interactive Search, Filters, and Teams Grid */}
        <TeamsDirectoryClient initialTeams={teams} categories={categories} />
      </div>
    </div>
  );
}
