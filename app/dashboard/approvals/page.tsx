"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Clock, AlertTriangle, CheckCircle2, ExternalLink, FileCheck, ShieldAlert, ArrowRight, X, ThumbsUp, ThumbsDown } from "lucide-react";
import { getPendingSubmissions, approveSubmission, rejectSubmission } from "@/lib/actions/tasks";
import { getWorkspaceContext } from "@/lib/actions/teams";
import { DisputeResolutionModal } from "@/components/tasks/dispute-resolution-modal";
import { SubmissionStatus, DisputeStatus } from "@prisma/client";

export default function ApprovalsPage() {
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTeamId, setActiveTeamId] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | undefined>(undefined);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [selectedDispute, setSelectedDispute] = useState<any | null>(null);
  const [rejectionDrawerSub, setRejectionDrawerSub] = useState<any | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [rejectionError, setRejectionError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    const contextRes = await getWorkspaceContext();
    if (contextRes.success && contextRes.data) {
      const { team, user } = contextRes.data;
      setCurrentUserId(user.id);
      if (team) {
        setActiveTeamId(team.id);
        const res = await getPendingSubmissions(team.id);
        if (res.success && res.data) {
          setSubmissions(res.data);
        }
      } else {
        setSubmissions([]);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleApprove = async (submission: any) => {
    setApprovingId(submission.id);
    await approveSubmission({
      submissionId: submission.id,
      approvedHours: submission.submittedHours,
      reviewerId: currentUserId,
      reviewerFeedback: "Verified by Team Admin",
    });
    setApprovingId(null);
    loadData();
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectionReason.trim()) {
      setRejectionError("Please provide a reason so the volunteer can revise their submission.");
      return;
    }

    setRejecting(true);
    setRejectionError(null);

    const res = await rejectSubmission({
      submissionId: rejectionDrawerSub.id,
      rejectionReason: rejectionReason.trim(),
      reviewerId: currentUserId,
    });

    setRejecting(false);

    if (res.success) {
      setRejectionDrawerSub(null);
      setRejectionReason("");
      loadData();
    } else {
      setRejectionError(res.error || "Failed to reject submission.");
    }
  };

  const pendingStandard = submissions.filter((s) => s.status === SubmissionStatus.PENDING);
  const disputedSubmissions = submissions.filter(
    (s) => s.status === SubmissionStatus.DISPUTED || s.disputeStatus === DisputeStatus.OPEN
  );

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-dark">
            Mobile-First Hour Approvals & Mediation
          </h1>
          <p className="text-sm text-brand-muted mt-0.5">
            Audit proof artifacts, lock verified hours to portfolios, or request revisions with 1-tap buttons.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs bg-orange-500 text-white font-bold px-3 py-1 rounded-full shadow-xs">
            {pendingStandard.length} Awaiting Verification
          </span>
        </div>
      </div>

      {loading && (
        <div className="py-16 text-center text-sm font-mono text-brand-muted animate-pulse">
          Querying approval records from database...
        </div>
      )}

      {/* Empty State */}
      {!loading && submissions.length === 0 && (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500 mb-3" />
          <h3 className="text-base font-semibold text-brand-dark">All caught up!</h3>
          <p className="text-xs text-brand-muted mt-1 max-w-sm mx-auto">
            No pending submissions or open hour disputes are currently awaiting your review.
          </p>
          <Link
            href="/dashboard/tasks"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-navy px-4 py-2 text-xs font-semibold text-white hover:bg-brand-navy-light transition-colors"
          >
            <span>Browse All Tasks</span>
          </Link>
        </div>
      )}

      {!loading && submissions.length > 0 && (
        <div className="space-y-8">
          {/* Section 1: Touch-Friendly Mobile Cards for Standard Pending Approvals */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-brand-navy flex items-center gap-2">
                <FileCheck className="h-4 w-4 text-orange-500" />
                <span>Pending Hour Verifications ({pendingStandard.length})</span>
              </h2>
            </div>

            {pendingStandard.length === 0 ? (
              <div className="p-6 bg-white rounded-xl border border-slate-200 text-xs text-brand-muted text-center">
                No regular pending submissions awaiting approval.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {pendingStandard.map((sub) => {
                  const links = Array.isArray(sub.links) ? (sub.links as string[]) : [];
                  return (
                    <div
                      key={sub.id}
                      className="bg-white rounded-2xl border border-slate-200 shadow-md p-5 flex flex-col justify-between space-y-4 hover:border-orange-300 transition-all"
                    >
                      <div className="space-y-3">
                        {/* Volunteer Header */}
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            {sub.volunteer.avatarUrl ? (
                              <img
                                src={sub.volunteer.avatarUrl}
                                alt={sub.volunteer.name || "Volunteer"}
                                className="h-11 w-11 rounded-xl object-cover border border-slate-200 shrink-0"
                              />
                            ) : (
                              <div className="h-11 w-11 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-sm shrink-0">
                                {(sub.volunteer.name || "V").substring(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <h4 className="font-bold text-slate-900 text-sm truncate">
                                {sub.volunteer.name || "Volunteer"}
                              </h4>
                              <span className="text-[11px] text-slate-400 block truncate">
                                {sub.volunteer.email}
                              </span>
                            </div>
                          </div>

                          {/* Claimed Hours Pill */}
                          <div className="px-3 py-1.5 rounded-xl bg-orange-50 border border-orange-200 text-center shrink-0">
                            <span className="text-base font-black text-orange-600 font-mono block leading-none">
                              {sub.submittedHours}h
                            </span>
                            <span className="text-[9px] font-bold uppercase tracking-wider text-orange-700 font-mono">
                              Claimed
                            </span>
                          </div>
                        </div>

                        {/* Task Information */}
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">
                            Task Deliverable
                          </span>
                          <h3 className="font-bold text-slate-900 text-sm">{sub.task.title}</h3>
                          <p className="text-xs text-slate-500">{sub.task.initiative?.title}</p>
                        </div>

                        {/* Notes */}
                        {sub.notes && (
                          <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-200/60 text-xs text-slate-700 italic">
                            "{sub.notes}"
                          </div>
                        )}

                        {/* Proof Links */}
                        {links.length > 0 && (
                          <div className="space-y-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono block">
                              Proof Artifacts
                            </span>
                            <div className="flex flex-wrap gap-2">
                              {links.map((link: string, i: number) => (
                                <a
                                  key={i}
                                  href={link}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-[11px] font-semibold text-orange-600 hover:underline font-mono bg-orange-50 px-2.5 py-1 rounded-lg border border-orange-200 flex items-center gap-1"
                                >
                                  <ExternalLink className="h-3 w-3" />
                                  <span>Proof Link #{i + 1}</span>
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Massive Touch-Friendly Buttons */}
                      <div className="pt-3 border-t border-slate-100 flex items-center gap-3">
                        <button
                          onClick={() => {
                            setRejectionDrawerSub(sub);
                            setRejectionReason("");
                            setRejectionError(null);
                          }}
                          className="flex-1 py-3 px-4 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-xs active:scale-98"
                        >
                          <ThumbsDown className="h-4 w-4" />
                          <span>Reject</span>
                        </button>

                        <button
                          onClick={() => handleApprove(sub)}
                          disabled={approvingId === sub.id}
                          className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 active:scale-98"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>{approvingId === sub.id ? "Locking..." : "Approve & Lock"}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Section 2: Active Hour Disputes Inbox */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-brand-navy flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-brand-amber" />
                <span>Hour Disputes Awaiting Mediation ({disputedSubmissions.length})</span>
              </h2>
            </div>

            {disputedSubmissions.length === 0 ? (
              <div className="p-6 bg-white rounded-xl border border-slate-200 text-xs text-brand-muted text-center">
                No active disputes currently open.
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-amber-200 shadow-sm overflow-hidden divide-y divide-amber-100">
                {disputedSubmissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-amber-50/20 hover:bg-amber-50/50 transition-colors"
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-brand-dark text-sm">
                          {sub.volunteer.name || sub.volunteer.email}
                        </span>
                        <span className="text-xs font-bold text-brand-amber bg-brand-amber-light px-2 py-0.5 rounded-full">
                          Dispute Open
                        </span>
                        <span className="text-xs font-mono text-slate-600">
                          Claiming {sub.submittedHours} hrs (Est: {sub.task.estimatedHours} hrs)
                        </span>
                      </div>

                      <h3 className="text-xs font-semibold text-slate-800">{sub.task.title}</h3>

                      <div className="p-2.5 rounded-lg bg-white border border-amber-200 text-xs">
                        <span className="font-semibold text-amber-900 block mb-0.5">Dispute Reason:</span>
                        <p className="text-slate-700 italic">"{sub.disputeReason || "No explanation entered"}"</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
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
            )}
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

      {/* Slide-Up Bottom Rejection Drawer */}
      {rejectionDrawerSub && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 animate-in slide-in-from-bottom duration-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="space-y-0.5">
                <h3 className="text-base font-bold text-slate-900">
                  Reject Work Submission
                </h3>
                <p className="text-xs text-slate-500">
                  For {rejectionDrawerSub.volunteer?.name || "volunteer"} • {rejectionDrawerSub.task?.title}
                </p>
              </div>
              <button
                onClick={() => setRejectionDrawerSub(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {rejectionError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {rejectionError}
              </div>
            )}

            <form onSubmit={handleConfirmReject} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mandatory Rejection Feedback *
                </label>
                <textarea
                  rows={3}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Explain why this work cannot be approved yet (e.g. proof link broken, deliverables incomplete, hours need adjustment)..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
                  required
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  The task will automatically return to &quot;In Progress&quot; so the volunteer can revise their work.
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setRejectionDrawerSub(null)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={rejecting}
                  className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-md shadow-red-600/20 transition-all disabled:opacity-50 flex items-center gap-1.5"
                >
                  <span>{rejecting ? "Rejecting..." : "Confirm Rejection"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
