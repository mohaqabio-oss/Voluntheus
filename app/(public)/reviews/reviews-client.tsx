"use client";

import React, { useState } from "react";
import { Star, Building2, ShieldCheck, Plus, Sparkles, Quote, Calendar } from "lucide-react";
import { CreateReviewModal } from "@/components/reviews/create-review-modal";

interface ReviewItem {
  id: string;
  rating: number;
  content: string;
  authorName: string | null;
  createdAt: string | Date;
  team: {
    id: string;
    name: string;
    slug: string;
    logoUrl: string | null;
    isVerified: boolean;
  };
  user?: {
    id: string;
    name: string | null;
    avatarUrl: string | null;
  } | null;
}

interface ReviewsClientProps {
  initialReviews: ReviewItem[];
  canReview: boolean;
  activeTeamId?: string;
  activeTeamName?: string;
  userId?: string;
  userName?: string;
}

export function ReviewsClient({
  initialReviews,
  canReview,
  activeTeamId,
  activeTeamName,
  userId,
  userName,
}: ReviewsClientProps) {
  const [reviews, setReviews] = useState<ReviewItem[]>(initialReviews);
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className="space-y-12">
      {/* Top CTA Banner for Team Admins */}
      {canReview && activeTeamId && (
        <div className="rounded-2xl bg-gradient-to-r from-orange-500/15 via-amber-500/10 to-transparent border border-orange-500/30 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 backdrop-blur-sm">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold font-mono text-orange-400 uppercase tracking-wider">
              <Sparkles className="h-3.5 w-3.5" />
              <span>TEAM COORDINATOR PRIVILEGE</span>
            </div>
            <h3 className="text-lg font-bold text-white">
              Share your experience leading <strong>{activeTeamName || "your organization"}</strong>
            </h3>
            <p className="text-xs text-slate-400 max-w-xl leading-relaxed">
              Help non-profits and volunteer teams worldwide learn how Voluntheus scales field missions and verified impact.
            </p>
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs shadow-lg shadow-orange-500/25 transition-all flex items-center gap-2 shrink-0 self-start sm:self-center"
          >
            <Plus className="h-4 w-4" />
            <span>Leave an Official Review</span>
          </button>
        </div>
      )}

      {/* Masonry Grid */}
      {reviews.length === 0 ? (
        <div className="text-center py-20 bg-slate-900/50 rounded-2xl border border-slate-800 p-8">
          <Quote className="h-10 w-10 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-white">No reviews yet</h3>
          <p className="text-xs text-slate-400 mt-1">Be the first organization lead to leave a review.</p>
        </div>
      ) : (
        <div className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6">
          {reviews.map((r) => (
            <div
              key={r.id}
              className="break-inside-avoid rounded-2xl bg-slate-900/80 border border-slate-800/90 p-6 shadow-xl hover:border-orange-500/40 transition-all duration-200 flex flex-col justify-between space-y-4 relative group"
            >
              <div className="space-y-3">
                {/* Organization & Author Header */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {r.team.logoUrl ? (
                      <img
                        src={r.team.logoUrl}
                        alt={r.team.name}
                        className="h-10 w-10 rounded-xl object-cover border border-slate-700 bg-white"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-orange-400 font-bold text-sm">
                        {r.team.name.substring(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h4 className="font-bold text-sm text-white">{r.team.name}</h4>
                        {r.team.isVerified && (
                          <span title="Verified Organization">
                            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400 block font-mono">
                        {r.authorName || "Organization Coordinator"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 5-Star Visual */}
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`h-4 w-4 ${
                        s <= r.rating ? "fill-amber-400 text-amber-400" : "text-slate-700"
                      }`}
                    />
                  ))}
                  <span className="text-[10px] font-mono text-slate-400 ml-1.5">
                    {r.rating}.0 / 5.0
                  </span>
                </div>

                {/* Testimonial Quote */}
                <p className="text-xs text-slate-300 leading-relaxed italic">
                  "{r.content}"
                </p>
              </div>

              {/* Timestamp */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                <span className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  <span>{new Date(r.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</span>
                </span>
                <span className="text-orange-400/80 font-semibold">Verified Deployment</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Review Submission Modal */}
      {canReview && activeTeamId && (
        <CreateReviewModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          teamId={activeTeamId}
          teamName={activeTeamName || "Your Organization"}
          userId={userId}
          defaultAuthorName={userName}
          onSuccess={() => {
            window.location.reload();
          }}
        />
      )}
    </div>
  );
}
