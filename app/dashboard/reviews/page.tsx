import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { SubmissionStatus, TaskStatus } from "@prisma/client";
import { loadShellContext } from "@/lib/server/shell-context";
import {
  getPendingSubmissions,
  getDisputedSubmissions,
  getTasks,
} from "@/lib/actions/tasks";
import {
  ReviewsQueueClient,
  type ReviewQueueItem,
  type DisputeQueueItem,
} from "@/components/reviews/reviews-queue-client";
import { WorkspaceTableSkeleton } from "@/components/dashboard/skeletons";
import { parseDeliverableLinks } from "@/lib/task-deliverables";

async function ReviewsQueueLoader() {
  const { authenticated, hasTeamAccess, context } = await loadShellContext();

  if (!authenticated) {
    redirect("/login?callbackUrl=/dashboard/reviews");
  }

  if (!hasTeamAccess || !context) {
    redirect("/explore/teams");
  }

  const isAdmin =
    context.role === "TEAM_ADMIN" || context.role === "MASTER_ADMIN";
  if (!isAdmin) {
    redirect("/dashboard");
  }

  const teamId = context.activeTeam?.id;

  const [pendingSubsRes, disputesRes, inReviewTasksRes] = await Promise.all([
    getPendingSubmissions(teamId, { take: 50 }),
    getDisputedSubmissions(teamId, { take: 50 }),
    getTasks({ teamId, status: TaskStatus.IN_REVIEW, take: 50 }),
  ]);

  const rawPendingSubs =
    pendingSubsRes.success && pendingSubsRes.data ? pendingSubsRes.data : [];
  const standardPendingSubs = rawPendingSubs.filter(
    (s: any) => s.status === SubmissionStatus.PENDING
  );

  const coveredTaskIds = new Set<string>();
  const pendingItems: ReviewQueueItem[] = standardPendingSubs.map((sub: any) => {
    coveredTaskIds.add(sub.taskId);
    const parsedDeliverables = parseDeliverableLinks(
      sub.deliverableLinks,
      sub.links
    );
    return {
      kind: "SUBMISSION",
      id: sub.id,
      taskId: sub.taskId,
      taskTitle: sub.task?.title || "مهمة",
      initiativeTitle: sub.task?.parentInitiative?.title || "مبادرة الفريق",
      volunteerName:
        sub.volunteer?.name || sub.volunteer?.email || "متطوع",
      volunteerEmail: sub.volunteer?.email || "",
      volunteerAvatarUrl: sub.volunteer?.avatarUrl || null,
      hoursClaimed: sub.submittedHours,
      estimatedHours: sub.task?.estimatedHours || sub.submittedHours,
      notes: sub.notes || null,
      structuredReport: sub.structuredReport || sub.notes || null,
      links: Array.isArray(sub.links) ? (sub.links as string[]) : [],
      deliverableLinks: parsedDeliverables,
      submittedAt: sub.createdAt ? new Date(sub.createdAt).toISOString() : null,
    };
  });

  // Include IN_REVIEW tasks that have no pending TaskSubmission yet (e.g. completed via Telegram bot)
  const rawInReviewTasks =
    inReviewTasksRes.success && inReviewTasksRes.data
      ? inReviewTasksRes.data
      : [];
  for (const task of rawInReviewTasks as any[]) {
    if (coveredTaskIds.has(task.id)) continue;
    const legacyLinks = task.submissionUrl ? [task.submissionUrl] : [];
    pendingItems.push({
      kind: "TASK_ONLY",
      id: task.id,
      taskId: task.id,
      taskTitle: task.title,
      initiativeTitle: task.parentInitiative?.title || "مبادرة الفريق",
      volunteerName:
        task.assignedTo?.name || task.assignedTo?.email || "متطوع",
      volunteerEmail: task.assignedTo?.email || "",
      volunteerAvatarUrl: task.assignedTo?.avatarUrl || null,
      hoursClaimed: task.actualHoursSpent || task.estimatedHours || 1,
      estimatedHours: task.estimatedHours || 1,
      notes: task.submissionText || "تم إرسال المهمة للمراجعة عبر تليجرام.",
      structuredReport:
        task.submissionText || "تم إرسال المهمة للمراجعة عبر تليجرام.",
      links: legacyLinks,
      deliverableLinks: parseDeliverableLinks(null, legacyLinks),
      submittedAt: task.updatedAt ? new Date(task.updatedAt).toISOString() : null,
    });
  }

  const rawDisputes =
    disputesRes.success && disputesRes.data ? disputesRes.data : [];
  const disputeItems: DisputeQueueItem[] = rawDisputes.map((d: any) => ({
    id: d.id,
    taskId: d.taskId,
    submittedHours: d.submittedHours,
    disputeReason: d.disputeReason || null,
    disputedAt: d.disputedAt ? new Date(d.disputedAt).toISOString() : null,
    volunteer: {
      id: d.volunteer?.id || "",
      name: d.volunteer?.name || null,
      email: d.volunteer?.email || "",
      avatarUrl: d.volunteer?.avatarUrl || null,
    },
    task: {
      id: d.task?.id || d.taskId,
      title: d.task?.title || "مهمة",
      estimatedHours: d.task?.estimatedHours || 0,
      parentInitiative: d.task?.parentInitiative
        ? { title: d.task.parentInitiative.title }
        : null,
    },
  }));

  return (
    <ReviewsQueueClient
      currentUserId={context.user.id}
      initialPending={pendingItems}
      initialDisputes={disputeItems}
    />
  );
}

export default function ReviewsPage() {
  return (
    <Suspense fallback={<WorkspaceTableSkeleton />}>
      <ReviewsQueueLoader />
    </Suspense>
  );
}

