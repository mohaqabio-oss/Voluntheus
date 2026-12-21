import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { loadShellContext } from "@/lib/server/shell-context";
import {
  getMasterAdminMetrics,
  getTeamDashboardMetrics,
  getVolunteerDashboardMetrics,
} from "@/lib/actions/metrics";
import { CommandCenterClient } from "@/components/dashboard/command-center-client";
import { DashboardSkeleton } from "@/components/dashboard/skeletons";

async function DashboardCommandCenterLoader() {
  const { authenticated, hasTeamAccess, context } = await loadShellContext();

  if (!authenticated) {
    redirect("/login?callbackUrl=/dashboard");
  }

  if (!hasTeamAccess || !context) {
    redirect("/dashboard/my-applications");
  }

  const { role, user, activeTeam } = context;

  // Strictly role-scoped server fetch — never fetch all 3 roles in parallel
  let masterData: any = null;
  let teamData: any = null;
  let volunteerData: any = null;

  if (role === "MASTER_ADMIN") {
    const res = await getMasterAdminMetrics();
    masterData = res.data;
  } else if (role === "TEAM_ADMIN" && activeTeam?.id) {
    const res = await getTeamDashboardMetrics(activeTeam.id);
    teamData = res.data;
  } else {
    const res = await getVolunteerDashboardMetrics();
    volunteerData = res.data;
  }

  return (
    <CommandCenterClient
      role={role}
      user={user}
      activeTeam={activeTeam}
      masterData={masterData}
      teamData={teamData}
      volunteerData={volunteerData}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardCommandCenterLoader />
    </Suspense>
  );
}
