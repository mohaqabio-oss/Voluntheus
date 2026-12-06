"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  ArrowRight,
} from "lucide-react";
import { getDisputedSubmissions } from "@/lib/actions/tasks";
import { getWorkspaceContext } from "@/lib/actions/teams";
import { DisputeResolutionModal } from "@/components/tasks/dispute-resolution-modal";

export default function DisputesPage() {
  const [disputes, setDisputes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | undefined>(undefined);
  const [selectedDispute, setSelectedDispute] = useState<any | null>(null);

  const loadData = async () => {
    setLoading(true);
    const contextRes = await getWorkspaceContext();
    if (contextRes.success && contextRes.data) {
      setCurrentUserId(contextRes.data.user.id);
      if (contextRes.data.team?.id) {
        const res = await getDisputedSubmissions(contextRes.data.team.id);
        if (res.success && res.data) {
          setDisputes(res.data);
        } else {
          setDisputes([]);
        }
      } else {
        setDisputes([]);
      }
    } else {
      setDisputes([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-dark flex items-center gap-2.5">
            <AlertTriangle className="h-6 w-6 text-brand-amber" />
            <span>Disputes Inbox & Mediation</span>
          </h1>
          <p className="text-sm text-brand-muted mt-0.5">
            Audit contested volunteer hours, review submitted evidence, and resolve claims with verified ledger entries.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs bg-brand-navy text-white font-bold px-3 py-1 rounded-full shadow-xs">
            {disputes.length} Active {disputes.length === 1 ? "Dispute" : "Disputes"}
          </span>
        </div>
      </div>

      {loading && (
        <div className="py-16 text-center text-sm font-mono text-brand-muted animate-pulse">
          Fetching disputed records from database...
        </div>
      )}

      {/* Clean "No Records Found" Empty State */}
      {!loading && disputes.length === 0 && (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center shadow-xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 mb-3 border border-emerald-100">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h3 className="text-base font-bold text-brand-dark">No records found</h3>
          <p className="text-xs text-brand-muted mt-1 max-w-md mx-auto leading-relaxed">
            There are currently no active hour disputes awaiting mediation in this team workspace. All hours have either been resolved or submitted routinely.
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <Link
              href="/dashboard/approvals"
              className="inline-flex items-center gap-2 rounded-lg bg-brand-navy px-4 py-2 text-xs font-semibold text-white hover:bg-brand-navy-light transition-colors shadow-xs"
            >
              <span>View Pending Approvals</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Disputes List */}
      {!loading && disputes.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-sm font-bold text-brand-navy uppercase tracking-wider">
            Open Claims ({disputes.length})
          </h2>

          <div className="bg-white rounded-2xl border border-amber-200 shadow-sm overflow-hidden divide-y divide-amber-100">
            {disputes.map((sub) => (
              <div
                key={sub.id}
                className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-amber-50/20 hover:bg-amber-50/50 transition-colors"
              >
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-2">
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-navy text-white text-[11px] font-bold">
                        {(sub.volunteer.name || "V").substring(0, 2).toUpperCase()}
                      </div>
                      <span className="font-bold text-brand-dark text-sm">
                        {sub.volunteer.name || sub.volunteer.email}
                      </span>
                    </div>

                    <span className="text-xs font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-200">
                      Dispute Open
                    </span>

                    <span className="text-xs font-mono text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
                      Claimed: <strong className="text-brand-orange">{sub.submittedHours} hrs</strong> (Est: {sub.task.estimatedHours} hrs)
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xs font-bold text-slate-800">{sub.task.title}</h3>
                    <p className="text-[11px] text-brand-muted">
                      {sub.task.initiative || sub.task.parentInitiative?.title || "Initiative"}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-white border border-amber-200/80 text-xs shadow-2xs">
                    <span className="font-bold text-amber-900 block mb-0.5">Volunteer's Contested Reason:</span>
                    <p className="text-slate-700 italic leading-relaxed">
                      "{sub.disputeReason || "No explanation entered"}"
                    </p>
                  </div>

                  {(() => {
                    const links = Array.isArray(sub.links) ? (sub.links as string[]) : [];
                    if (links.length === 0) return null;
                    return (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {links.map((link: string, i: number) => (
                          <a
                            key={i}
                            href={link}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] text-brand-orange hover:underline font-mono flex items-center gap-1"
                          >
                            <ExternalLink className="h-3 w-3" />
                            <span>Proof Link #{i + 1}</span>
                          </a>
                        ))}
                      </div>
                    );
                  })()}
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                  <button
                    onClick={() => setSelectedDispute(sub)}
                    className="px-4 py-2 rounded-lg bg-brand-navy text-white text-xs font-semibold hover:bg-brand-navy-light transition-colors shadow-sm flex items-center gap-1.5"
                  >
                    <AlertTriangle className="h-3.5 w-3.5 text-brand-amber" />
                    <span>Mediate Dispute</span>
                  </button>

                  <Link
                    href={`/dashboard/tasks/${sub.taskId}`}
                    className="px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Dispute Resolution Modal */}
      {selectedDispute && (
        <DisputeResolutionModal
          isOpen={!!selectedDispute}
          onClose={() => setSelectedDispute(null)}
          submission={{
            id: selectedDispute.id,
            submittedHours: selectedDispute.submittedHours,
            disputeReason: selectedDispute.disputeReason,
            volunteer: selectedDispute.volunteer,
            task: {
              title: selectedDispute.task.title,
              estimatedHours: selectedDispute.task.estimatedHours,
            },
          }}
          reviewerId={currentUserId}
          onSuccess={() => {
            setSelectedDispute(null);
            loadData();
          }}
        />
      )}
    </div>
  );
}
