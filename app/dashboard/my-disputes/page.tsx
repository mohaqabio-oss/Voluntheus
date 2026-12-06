"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";
import { getMyDisputes } from "@/lib/actions/tasks";
import { getWorkspaceContext } from "@/lib/actions/teams";

export default function MyDisputesPage() {
  const { data: session } = useSession();
  const [disputes, setDisputes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    let userId = session?.user?.id;
    if (!userId) {
      const ctxRes = await getWorkspaceContext();
      userId = ctxRes.success ? ctxRes.data?.user?.id : undefined;
    }
    if (userId) {
      const res = await getMyDisputes(userId);
      if (res.success && res.data) {
        setDisputes(res.data);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [session]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-dark flex items-center gap-2.5">
            <AlertTriangle className="h-6 w-6 text-brand-amber" />
            <span>My Hour Disputes</span>
          </h1>
          <p className="text-sm text-brand-muted mt-0.5">
            Track status and coordinator resolution notes for any contested volunteer work hours.
          </p>
        </div>
      </div>

      {loading && (
        <div className="py-16 text-center text-sm font-mono text-brand-muted animate-pulse">
          Querying dispute history from database...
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
            You do not have any open or contested hour disputes. All your submitted contributions are either verified or under standard review.
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <Link
              href="/dashboard/my-tasks"
              className="inline-flex items-center gap-2 rounded-lg bg-brand-orange px-4 py-2 text-xs font-semibold text-white hover:bg-brand-orange-hover transition-colors shadow-xs"
            >
              <span>View Assigned Tasks</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Disputes List */}
      {!loading && disputes.length > 0 && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
            {disputes.map((sub) => {
              const isResolved =
                sub.disputeStatus === "RESOLVED_APPROVED" || sub.disputeStatus === "RESOLVED_REJECTED";
              return (
                <div key={sub.id} className="p-5 space-y-3 hover:bg-slate-50/70 transition-colors">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-800">{sub.task.title}</h3>
                      <p className="text-xs text-brand-muted">
                        {(sub.task.parentInitiative || sub.task.initiative)?.team?.name || "Voluntheus Team"}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                          sub.disputeStatus === "RESOLVED_APPROVED"
                            ? "bg-emerald-100 text-emerald-800"
                            : sub.disputeStatus === "RESOLVED_REJECTED"
                            ? "bg-red-100 text-red-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {sub.disputeStatus || "Dispute Under Review"}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                    <span className="font-semibold text-slate-700">Contested Claim:</span>
                    <p className="text-slate-600 italic">"{sub.disputeReason || "No explanation entered"}"</p>
                    <div className="pt-1 text-slate-500 font-mono">
                      Claimed: {sub.submittedHours} hrs | Approved: {sub.approvedHours ?? "Pending"} hrs
                    </div>
                  </div>

                  {sub.disputeResolutionNotes && (
                    <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-200 text-xs space-y-1">
                      <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                        <ShieldCheck className="h-4 w-4 text-emerald-600" />
                        <span>Coordinator Resolution Notes:</span>
                      </span>
                      <p className="text-emerald-800">{sub.disputeResolutionNotes}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
