import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { loadShellContext } from "@/lib/server/shell-context";
import { requireTeamMember } from "@/lib/auth-guards";
import { getTeamRoster } from "@/lib/actions/team-management";
import { getTeamDepartments } from "@/lib/actions/departments";
import { getTeamWorkload } from "@/lib/actions/tasks";
import {
  ALL_TEAM_PERMISSIONS,
  getEffectiveTeamPermissions,
} from "@/lib/team-permissions";
import {
  TeamWorkspaceClient,
  type TeamMemberRow,
  type TeamDepartmentRow,
} from "@/components/team/team-workspace-client";
import { WorkspaceTableSkeleton } from "@/components/dashboard/skeletons";

async function TeamWorkspaceLoader() {
  const { authenticated, hasTeamAccess, context } = await loadShellContext();

  if (!authenticated) {
    redirect("/login?callbackUrl=/dashboard/team");
  }

  if (!hasTeamAccess || !context) {
    redirect("/explore/teams");
  }

  const isAdmin =
    context.role === "TEAM_ADMIN" || context.role === "MASTER_ADMIN";
  if (!isAdmin || !context.activeTeam?.id) {
    redirect("/dashboard");
  }

  const teamId = context.activeTeam.id;

  const [callerCtx, rosterRes, deptsRes, workloadRes] = await Promise.all([
    requireTeamMember(teamId),
    getTeamRoster(teamId, { take: 100 }),
    getTeamDepartments(teamId),
    getTeamWorkload(teamId),
  ]);

  const activeTasksMap = new Map<string, number>();
  if (workloadRes.success && workloadRes.data) {
    for (const w of workloadRes.data as any[]) {
      activeTasksMap.set(w.user.id, w.user.assignedTasks?.length ?? 0);
    }
  }

  const members: TeamMemberRow[] =
    rosterRes.success && rosterRes.data
      ? rosterRes.data.map((m) => ({
          id: m.id,
          userId: m.userId,
          role: m.role,
          permissions: getEffectiveTeamPermissions(m.role, false, m.permissions),
          academicRole: m.academicRole,
          customTitle: m.customTitle,
          departmentId: m.departmentId,
          departmentName: m.department?.name ?? null,
          activeTasksCount: activeTasksMap.get(m.user.id) ?? 0,
          user: {
            id: m.user.id,
            name: m.user.name,
            email: m.user.email,
            avatarUrl: m.user.avatarUrl,
            totalVerifiedHours: m.user.totalVerifiedHours,
            xp: m.user.xp,
            busyUntil: m.user.busyUntil
              ? new Date(m.user.busyUntil).toISOString()
              : null,
          },
        }))
      : [];

  const departments: TeamDepartmentRow[] =
    deptsRes.success && deptsRes.data
      ? deptsRes.data.map((d) => ({
          id: d.id,
          name: d.name,
          membersCount: d._count?.members ?? 0,
        }))
      : [];

  return (
    <TeamWorkspaceClient
      teamId={teamId}
      teamName={context.activeTeam.name}
      teamSlug={context.activeTeam.slug}
      callerRole={callerCtx.role}
      callerIsTeamOwner={callerCtx.isTeamOwner || callerCtx.isMasterAdmin}
      callerPermissions={
        callerCtx.isMasterAdmin || callerCtx.isTeamOwner
          ? ALL_TEAM_PERMISSIONS
          : callerCtx.permissions
      }
      initialMembers={members}
      initialDepartments={departments}
    />
  );
}

export default function TeamPage() {
  return (
    <Suspense fallback={<WorkspaceTableSkeleton />}>
      <TeamWorkspaceLoader />
    </Suspense>
  );
}
