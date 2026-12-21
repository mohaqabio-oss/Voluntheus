"use client";

import React, { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { getAdminTeamsForUser } from "@/lib/actions/projects";
import { TeamActionButtons } from "@/components/collaboration/team-action-buttons";

interface TeamHubActionsProps {
  targetTeam: {
    id: string;
    slug: string;
    name: string;
    logoUrl?: string | null;
  };
}

/**
 * Client Island for session-dependent collaboration & proposal CTAs,
 * allowing the canonical /teams/[slug] page to remain ISR-cached without
 * invoking cookies()/getServerSession() during RSC render.
 */
export function TeamHubActions({ targetTeam }: TeamHubActionsProps) {
  const { data: session, status } = useSession();
  const [senderTeams, setSenderTeams] = useState<{ id: string; name: string }[]>(
    []
  );
  const [isCurrentTeamAdmin, setIsCurrentTeamAdmin] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadAdminTeams() {
      if (status !== "authenticated" || !session?.user?.id) {
        if (active) {
          setSenderTeams([]);
          setIsCurrentTeamAdmin(false);
        }
        return;
      }

      const res = await getAdminTeamsForUser();
      if (!active) return;

      if (res.success && res.data) {
        const currentAdmin = res.data.some((t) => t.id === targetTeam.id);
        setIsCurrentTeamAdmin(currentAdmin);
        setSenderTeams(res.data.filter((t) => t.id !== targetTeam.id));
      }
    }
    loadAdminTeams();
    return () => {
      active = false;
    };
  }, [status, session?.user?.id, targetTeam.id]);

  const isLoggedIn = status === "authenticated" && Boolean(session?.user?.id);

  return (
    <TeamActionButtons
      targetTeam={targetTeam}
      isLoggedIn={isLoggedIn}
      canRequestCollaboration={isLoggedIn && senderTeams.length > 0}
      canSubmitProposal={isLoggedIn && !isCurrentTeamAdmin}
      senderTeams={senderTeams}
    />
  );
}
