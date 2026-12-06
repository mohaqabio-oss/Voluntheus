"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useDebounce } from "@/hooks/use-debounce";
import {
  Users,
  Search,
  Award,
  Clock,
  ExternalLink,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Lock,
} from "lucide-react";
import { PublicVolunteerItem } from "@/lib/actions/public-directory";

interface VolunteersDirectoryClientProps {
  initialVolunteers: PublicVolunteerItem[];
}

export function VolunteersDirectoryClient({
  initialVolunteers,
}: VolunteersDirectoryClientProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearchQuery = useDebounce(searchQuery, 300);

  const filteredVolunteers = useMemo(() => {
    if (!debouncedSearchQuery.trim()) return initialVolunteers;
    const q = debouncedSearchQuery.toLowerCase();

    return initialVolunteers.filter((v) => {
      const nameMatch = v.name ? v.name.toLowerCase().includes(q) : false;
      const headlineMatch = v.headline ? v.headline.toLowerCase().includes(q) : false;
      const bioMatch = v.bio ? v.bio.toLowerCase().includes(q) : false;
      const skillsMatch = v.skills.some((s) => s.toLowerCase().includes(q));

      return nameMatch || headlineMatch || bioMatch || skillsMatch;
    });
  }, [initialVolunteers, debouncedSearchQuery]);

  return (
    <div className="space-y-8">
      {/* Privacy Guarantee Notice Banner */}
      <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4 sm:p-5 flex items-start gap-3.5 text-xs text-sky-950 shadow-2xs">
        <ShieldCheck className="h-5 w-5 text-sky-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <span className="font-bold text-sm text-sky-950 block">
            Public & Cryptographically Verifiable Portfolios Only
          </span>
          <p className="text-sky-800 leading-relaxed text-[11px] sm:text-xs">
            In strict compliance with volunteer privacy guidelines, this public directory exclusively lists volunteers who have voluntarily opted-in to public showcase. All hours and deliverables shown here are backed by verified audit records.
          </p>
        </div>
      </div>

      {/* Search Input Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search volunteers by name, verified skills (e.g. 'Logistics', 'Field Triage'), or background..."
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
      </div>

      {/* Results Counter */}
      <div className="flex items-center justify-between text-xs text-brand-muted font-mono px-1">
        <span>
          Showing {filteredVolunteers.length} of {initialVolunteers.length} Public Volunteers
        </span>
        {searchQuery && (
          <span>
            Query: <strong className="text-brand-orange">"{searchQuery}"</strong>
          </span>
        )}
      </div>

      {/* Volunteers Grid */}
      {filteredVolunteers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-16 text-center space-y-3">
          <Users className="mx-auto h-12 w-12 text-slate-300" />
          <h3 className="text-base font-bold text-brand-dark">No public volunteers found</h3>
          <p className="text-xs text-brand-muted max-w-md mx-auto">
            No public profiles matched "{searchQuery}". Remember that only volunteers who explicitly enabled public portfolio visibility appear in this directory.
          </p>
          <button
            onClick={() => setSearchQuery("")}
            className="mt-2 px-4 py-2 rounded-lg bg-brand-navy text-white text-xs font-semibold hover:bg-brand-navy-light"
          >
            Clear Search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredVolunteers.map((vol) => (
            <div
              key={vol.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:border-slate-300 hover:shadow-md transition-all flex flex-col justify-between space-y-5 group"
            >
              <div className="space-y-4">
                {/* Header with Avatar & Verified Hours Badge */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-navy to-brand-navy-dark text-white font-black text-base shadow-sm group-hover:scale-105 transition-transform">
                      {(vol.name || "Vol").substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-bold text-brand-dark text-base group-hover:text-brand-orange transition-colors">
                        {vol.name || "Civic Volunteer"}
                      </h3>
                      <p className="text-xs text-brand-muted line-clamp-1">
                        {vol.headline || "Verified Impact Contributor"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Verified Hours Bar */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs font-mono">
                  <span className="flex items-center gap-1.5 text-slate-500">
                    <Clock className="h-3.5 w-3.5 text-brand-orange" />
                    <span>Verified Hours:</span>
                  </span>
                  <span className="font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    {vol.totalVerifiedHours} Hours
                  </span>
                </div>

                {/* Bio snippet */}
                {vol.bio && (
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {vol.bio}
                  </p>
                )}

                {/* Endorsed Skills Badges */}
                {vol.skills && vol.skills.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Endorsed Capabilities
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {vol.skills.slice(0, 4).map((skill) => (
                        <span
                          key={skill}
                          className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-semibold text-slate-700"
                        >
                          {skill}
                        </span>
                      ))}
                      {vol.skills.length > 4 && (
                        <span className="text-[10px] text-slate-400 font-mono self-center">
                          +{vol.skills.length - 4} more
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Action Button */}
              <div className="pt-4 border-t border-slate-100">
                <Link
                  href={`/p/${vol.portfolioSlug}`}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold transition-all shadow-xs"
                >
                  <Award className="h-3.5 w-3.5 text-brand-orange" />
                  <span>Inspect Public Portfolio</span>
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
