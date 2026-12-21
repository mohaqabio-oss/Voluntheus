import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { loadShellContext } from "@/lib/server/shell-context";
import {
  getTasks,
  getOpenShiftTasks,
  getCalendarTasks,
  getTeamWorkload,
} from "@/lib/actions/tasks";
import { getInitiatives } from "@/lib/actions/initiatives";
import { getTeamDepartments } from "@/lib/actions/departments";
import {
  TasksWorkspaceClient,
  type SerializedTaskRow,
} from "@/components/tasks/tasks-workspace-client";
import { WorkspaceTableSkeleton } from "@/components/dashboard/skeletons";
import type { SmartMemberOption } from "@/components/tasks/create-task-modal";
import type { CalendarTaskSummary } from "@/components/tasks/calendar-panel";

interface TasksPageProps {
  searchParams?: Promise<{ create?: string; tab?: string }>;
}

async function TasksWorkspaceLoader({
  createParam,
  tabParam,
}: {
  createParam?: string;
  tabParam?: string;
}) {
  const { authenticated, hasTeamAccess, context } = await loadShellContext();

  if (!authenticated) {
    redirect("/login?callbackUrl=/dashboard/tasks");
  }

  if (!hasTeamAccess || !context) {
    redirect("/explore/teams");
  }

  const { role, user, activeTeam } = context;
  const isAdmin = role === "TEAM_ADMIN" || role === "MASTER_ADMIN";
  const teamId = activeTeam?.id;
  const nowIso = new Date().toISOString();

  // Batch queries into pairs to stay safely under Hostinger MySQL connection_limit=5
  const [tasksRes, openTasksRes] = await Promise.all([
    getTasks({ teamId, take: 80 }),
    getOpenShiftTasks({ teamId }),
  ]);

  const [calendarRes, departmentsRes] = await Promise.all([
    getCalendarTasks({ monthDate: nowIso, teamId }),
    teamId
      ? getTeamDepartments(teamId)
      : Promise.resolve({ success: true, data: [] as any[] }),
  ]);

  const [workloadRes, initiativesRes] = await Promise.all([
    isAdmin && teamId
      ? getTeamWorkload(teamId)
      : Promise.resolve({ success: true, data: [] as any[] }),
    isAdmin && teamId
      ? getInitiatives(teamId)
      : Promise.resolve({ success: true, data: [] as any[] }),
  ]);

  const rawTasks = tasksRes.success && tasksRes.data ? tasksRes.data : [];
  const serializedTasks: SerializedTaskRow[] = rawTasks.map((t: any) => ({
    id: t.id,
    title: t.title,
    description: t.description || "",
    estimatedHours: t.estimatedHours,
    priority: t.priority,
    status: t.status,
    deadline: t.deadline ? new Date(t.deadline).toISOString() : null,
    initiative: t.initiative ?? null,
    departmentId: t.departmentId ?? null,
    department: t.department ?? null,
    parentInitiative: t.parentInitiative
      ? { id: t.parentInitiative.id, title: t.parentInitiative.title }
      : null,
    assignedTo: t.assignedTo ?? null,
    _count: t._count,
  }));

  const rawOpenTasks =
    openTasksRes.success && openTasksRes.data ? openTasksRes.data : [];
  const serializedOpenTasks = rawOpenTasks.map((t: any) => ({
    ...t,
    deadline: t.deadline ? new Date(t.deadline).toISOString() : null,
    createdAt: t.createdAt ? new Date(t.createdAt).toISOString() : "",
  }));

  const calendarTasks: CalendarTaskSummary[] =
    calendarRes.success && calendarRes.data
      ? (calendarRes.data as CalendarTaskSummary[])
      : [];

  const rawWorkload =
    workloadRes.success && workloadRes.data ? workloadRes.data : [];
  const serializedWorkload = rawWorkload.map((m: any) => ({
    ...m,
    user: {
      ...m.user,
      busyUntil: m.user.busyUntil
        ? new Date(m.user.busyUntil).toISOString()
        : null,
      assignedTasks: (m.user.assignedTasks || []).map((t: any) => ({
        ...t,
        deadline: t.deadline ? new Date(t.deadline).toISOString() : null,
      })),
    },
  }));

  const smartMembers: SmartMemberOption[] = serializedWorkload.map((m: any) => ({
    id: m.id,
    role: m.role,
    academicRole: m.academicRole,
    departmentId: m.department?.id ?? null,
    department: m.department ?? null,
    activeTasksCount: m.user.assignedTasks?.length ?? 0,
    user: {
      id: m.user.id,
      name: m.user.name,
      email: m.user.email,
      avatarUrl: m.user.avatarUrl,
      busyUntil: m.user.busyUntil,
      busyReason: m.user.busyReason,
    },
  }));

  const initiatives =
    initiativesRes.success && initiativesRes.data
      ? initiativesRes.data.map((i: any) => ({ id: i.id, title: i.title }))
      : [];

  const departments =
    departmentsRes.success && departmentsRes.data
      ? departmentsRes.data.map((d: any) => ({ id: d.id, name: d.name }))
      : [];

  const validTabs = isAdmin
    ? ["team-tasks", "open-tasks", "calendar", "workload"]
    : ["team-tasks", "open-tasks", "calendar"];
  const initialTab =
    tabParam && validTabs.includes(tabParam) ? tabParam : "team-tasks";

  return (
    <TasksWorkspaceClient
      role={role}
      currentUserId={user.id}
      activeTeamId={teamId}
      initialTasks={serializedTasks}
      initialOpenTasks={serializedOpenTasks}
      initialCalendarTasks={calendarTasks}
      initialMonthIso={nowIso}
      initialWorkloadMembers={serializedWorkload}
      initiatives={initiatives}
      departments={departments}
      smartMembers={smartMembers}
      initialCreateOpen={createParam === "1"}
      initialTab={initialTab}
    />
  );
}

export default async function TasksPage({ searchParams }: TasksPageProps) {
  const params = searchParams ? await searchParams : {};
  return (
    <Suspense fallback={<WorkspaceTableSkeleton />}>
      <TasksWorkspaceLoader
        createParam={params.create}
        tabParam={params.tab}
      />
    </Suspense>
  );
}
