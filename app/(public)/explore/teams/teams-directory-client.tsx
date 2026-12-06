"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useDebounce } from "@/hooks/use-debounce";
import {
  Building2,
  Search,
  Users,
  Layers,
  ExternalLink,
  ShieldCheck,
  ArrowRight,
  Filter,
} from "lucide-react";
import { PublicTeamItem } from "@/lib/actions/public-directory";
import { TeamCategoryWithCount } from "@/lib/actions/categories";

interface TeamsDirectoryClientProps {
  initialTeams: PublicTeamItem[];
  categories: TeamCategoryWithCount[];
}

export function TeamsDirectoryClient({
  initialTeams,
  categories,
}: TeamsDirectoryClientProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearchQuery = useDebounce(searchQuery, 300);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const filteredTeams = useMemo(() => {
    return initialTeams.filter((team) => {
      const matchesSearch =
        !debouncedSearchQuery.trim() ||
        team.name.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) ||
        (team.description && team.description.toLowerCase().includes(debouncedSearchQuery.toLowerCase()));

      const matchesCategory =
        selectedCategory === "all" ||
        team.category?.slug === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [initialTeams, debouncedSearchQuery, selectedCategory]);

  return (
    <div className="space-y-8">
      {/* Search & Category Filter Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
        {/* Search Input Bar */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search teams by name, mission, or initiative keywords..."
            className="w-full pl-12 pr-4 py-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange text-brand-dark bg-slate-50/50"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 hover:text-slate-600"
            >
              Clear
            </button>
          )}
        </div>

        {/* Category Pill Filters */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 uppercase tracking-wider">
            <Filter className="h-3.5 w-3.5 text-brand-orange" />
            <span>Filter by Organization Classification</span>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              onClick={() => setSelectedCategory("all")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                selectedCategory === "all"
                  ? "bg-brand-navy text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All Categories ({initialTeams.length})
            </button>

            {categories.map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    active
                      ? "bg-brand-orange text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {cat.name} {cat._count?.teams !== undefined ? `(${cat._count.teams})` : ""}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-brand-muted font-mono px-1">
        <span>
          Showing {filteredTeams.length} of {initialTeams.length} Registered Teams
        </span>
        {selectedCategory !== "all" && (
          <span>
            Category: <strong className="text-brand-orange">{selectedCategory}</strong>
          </span>
        )}
      </div>

      {/* Teams Grid */}
      {filteredTeams.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-16 text-center space-y-3">
          <Building2 className="mx-auto h-12 w-12 text-slate-300" />
          <h3 className="text-base font-bold text-brand-dark">No organizations found</h3>
          <p className="text-xs text-brand-muted max-w-md mx-auto">
            We couldn't find any teams matching "{searchQuery}". Try searching with broader keywords or resetting the category filter.
          </p>
          <button
            onClick={() => {
              setSearchQuery("");
              setSelectedCategory("all");
            }}
            className="mt-2 px-4 py-2 rounded-lg bg-brand-navy text-white text-xs font-semibold hover:bg-brand-navy-light"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTeams.map((team) => (
            <div
              key={team.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:border-slate-300 hover:shadow-md transition-all flex flex-col justify-between space-y-5 group"
            >
              <div className="space-y-3">
                {/* Header: Logo / Initials + Verification Badge */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-navy text-white font-bold text-lg shadow-sm group-hover:scale-105 transition-transform">
                    {team.name.substring(0, 2).toUpperCase()}
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    {team.isVerified && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                        <ShieldCheck className="h-3 w-3" />
                        <span>Verified</span>
                      </span>
                    )}

                    {team.category && (
                      <span className="text-[10px] font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">
                        {team.category.name}
                      </span>
                    )}
                  </div>
                </div>

                {/* Team Name */}
                <h3 className="text-lg font-bold text-brand-dark group-hover:text-brand-orange transition-colors">
                  {team.name}
                </h3>

                {/* Description */}
                <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                  {team.description || "Active community coordination team mobilizing volunteer service."}
                </p>
              </div>

              {/* Footer Metrics & Action */}
              <div className="pt-4 border-t border-slate-100 space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-500 font-mono">
                  <span className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-brand-navy" />
                    <span>{team._count.members} Volunteers</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-brand-orange" />
                    <span>{team._count.initiatives} Initiatives</span>
                  </span>
                </div>

                <Link
                  href={`/teams/${team.slug}`}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-100 hover:bg-brand-navy hover:text-white text-brand-navy text-xs font-bold transition-all"
                >
                  <span>View Team Profile & Initiatives</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
