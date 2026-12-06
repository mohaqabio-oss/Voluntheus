import React from "react";
import type { Metadata } from "next";
import { Star, ShieldCheck, Sparkles, HeartHandshake } from "lucide-react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getReviews } from "@/lib/actions/reviews";
import { requireTeamAdmin } from "@/lib/auth-guards";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { ReviewsClient } from "./reviews-client";

export const metadata: Metadata = {
  title: "Testimonials & Reviews | Voluntheus",
  description:
    "Read verified reviews and community testimonials from non-profit leaders, emergency relief coordinators, and active volunteers powered by Voluntheus.",
};

export default async function ReviewsPage() {
  const session = await getServerSession(authOptions);
  const reviewsRes = await getReviews();
  const initialReviews = reviewsRes.success && reviewsRes.data ? reviewsRes.data : [];

  let canReview = false;
  let activeTeamId: string | undefined = undefined;
  let activeTeamName: string | undefined = undefined;

  if (session?.user?.id) {
    try {
      const adminCtx = await requireTeamAdmin(session.user.activeTeamId ?? undefined);
      canReview = adminCtx.isTeamAdmin;
      activeTeamId = adminCtx.teamId;
      activeTeamName = adminCtx.team.name;
    } catch {
      canReview = false;
    }
  }

  const avgRating =
    initialReviews.length > 0
      ? (
          initialReviews.reduce((acc, r) => acc + (r.rating || 5), 0) /
          initialReviews.length
        ).toFixed(1)
      : null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-orange-500 selection:text-white">
      <PublicHeader />

      <main className="flex-1 py-16 px-4 md:px-8 max-w-7xl mx-auto w-full space-y-12">
        {/* Hero Section */}
        <div className="text-center space-y-4 max-w-3xl mx-auto pt-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs font-mono font-bold tracking-wide">
            <HeartHandshake className="h-3.5 w-3.5 text-orange-400" />
            <span>COMMUNITY TESTIMONIALS</span>
          </div>

          <h1 className="text-3xl md:text-5xl font-black tracking-tight text-white leading-tight">
            Trusted by Non-Profits, Foundations &{" "}
            <span className="bg-gradient-to-r from-orange-400 via-orange-500 to-amber-300 bg-clip-text text-transparent">
              Global Volunteer Teams
            </span>
          </h1>

          <p className="text-slate-400 text-sm md:text-base leading-relaxed">
            See how coordinators worldwide eliminate administrative bottlenecks, verify community hours, and build verifiable volunteer portfolios.
          </p>

          {avgRating && (
            <div className="pt-2 flex items-center justify-center gap-6 text-xs text-slate-400 font-mono">
              <span className="flex items-center gap-1.5">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                <strong className="text-white font-bold">{avgRating} / 5.0</strong> Average Rating
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <strong className="text-white font-bold">100%</strong> Verified Organizations
              </span>
            </div>
          )}
        </div>

        {/* Reviews Masonry & Interactive Submissions */}
        <ReviewsClient
          initialReviews={initialReviews as any}
          canReview={Boolean(canReview && activeTeamId)}
          activeTeamId={activeTeamId}
          activeTeamName={activeTeamName}
          userId={session?.user?.id}
          userName={session?.user?.name || undefined}
        />
      </main>

      <PublicFooter />
    </div>
  );
}
