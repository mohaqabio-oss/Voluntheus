"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Handshake, Lightbulb, LogIn } from "lucide-react";
import { RequestCollaborationModal } from "./request-collaboration-modal";
import { SubmitProposalModal } from "./submit-proposal-modal";

interface TeamActionButtonsProps {
  targetTeam: {
    id: string;
    slug: string;
    name: string;
    logoUrl?: string | null;
  };
  isLoggedIn: boolean;
  canRequestCollaboration: boolean; // LEAD or MASTER_ADMIN of a different team
  canSubmitProposal: boolean; // Standalone member/expert (not team admin of this team)
  senderTeams: {
    id: string;
    name: string;
  }[];
}

export function TeamActionButtons({
  targetTeam,
  isLoggedIn,
  canRequestCollaboration,
  canSubmitProposal,
  senderTeams,
}: TeamActionButtonsProps) {
  const [collabModalOpen, setCollabModalOpen] = useState(false);
  const [proposalModalOpen, setProposalModalOpen] = useState(false);

  if (!isLoggedIn) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href={`/login?callbackUrl=/teams/${targetTeam.slug}`}
          prefetch={false}
          className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-xs hover:border-orange-500 hover:text-orange-600 transition-all"
        >
          <LogIn className="h-4 w-4 text-orange-500" />
          <span>سجل الدخول لتقديم مقترح أو طلب تعاون</span>
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        {/* Logic 1 (B2B): If logged-in user is LEAD or MASTER_ADMIN of a different team */}
        {canRequestCollaboration && (
          <button
            type="button"
            onClick={() => setCollabModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-2xl bg-orange-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-orange-600/20 hover:bg-orange-500 active:scale-98 transition-all"
          >
            <Handshake className="h-4 w-4" />
            <span>طلب تعاون مؤسسي</span>
          </button>
        )}

        {/* Logic 2 (B2C): If logged-in user is a standalone member/expert */}
        {canSubmitProposal && (
          <button
            type="button"
            onClick={() => setProposalModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-2xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-md shadow-amber-500/20 hover:bg-amber-400 active:scale-98 transition-all"
          >
            <Lightbulb className="h-4 w-4 text-slate-950" />
            <span>تقديم مقترح للفريق</span>
          </button>
        )}
      </div>

      {/* Modals */}
      {canRequestCollaboration && (
        <RequestCollaborationModal
          isOpen={collabModalOpen}
          onClose={() => setCollabModalOpen(false)}
          receiverTeam={targetTeam}
          senderTeams={senderTeams}
        />
      )}

      {canSubmitProposal && (
        <SubmitProposalModal
          isOpen={proposalModalOpen}
          onClose={() => setProposalModalOpen(false)}
          receiverTeam={targetTeam}
        />
      )}
    </>
  );
}
