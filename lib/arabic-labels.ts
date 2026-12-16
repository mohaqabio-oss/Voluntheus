import {
  ApplicationStatus,
  DisputeStatus,
  SubmissionStatus,
  TaskPriority,
  TaskStatus,
  TeamRole,
} from "@prisma/client";

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  OPEN: "مفتوحة",
  ASSIGNED: "مُسنَدة",
  IN_PROGRESS: "قيد التنفيذ",
  IN_REVIEW: "قيد المراجعة",
  COMPLETED: "مكتملة",
  REJECTED: "معتذر عنها",
  CANCELLED: "ملغاة",
};

export const TASK_STATUS_STYLES: Record<TaskStatus, string> = {
  OPEN: "bg-[#F0FDFA] text-[#0D9488] border border-[#CCFBF1]",
  ASSIGNED: "bg-indigo-50 text-indigo-700 border border-indigo-200",
  IN_PROGRESS: "bg-amber-50 text-amber-800 border border-amber-200",
  IN_REVIEW: "bg-sky-50 text-sky-800 border border-sky-200",
  COMPLETED: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  REJECTED: "bg-rose-50 text-rose-700 border border-rose-200",
  CANCELLED: "bg-slate-100 text-[#475569] border border-[#E2E8F0]",
};

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: "منخفضة",
  MEDIUM: "متوسطة",
  HIGH: "مرتفعة",
  URGENT: "طارئة",
};

export const TASK_PRIORITY_STYLES: Record<TaskPriority, string> = {
  LOW: "bg-slate-100 text-[#475569] border border-[#E2E8F0]",
  MEDIUM: "bg-sky-50 text-sky-700 border border-sky-200",
  HIGH: "bg-amber-50 text-amber-800 border border-amber-200",
  URGENT: "bg-rose-50 text-rose-700 border border-rose-200",
};

export const SUBMISSION_STATUS_LABELS: Record<SubmissionStatus, string> = {
  PENDING: "بانتظار المراجعة",
  APPROVED: "معتمد",
  REJECTED: "مرفوض",
  DISPUTED: "قيد الاعتراض",
};

export const DISPUTE_STATUS_LABELS: Record<DisputeStatus, string> = {
  OPEN: "اعتراض مفتوح",
  UNDER_REVIEW: "قيد التحكيم",
  RESOLVED_APPROVED: "تمت التسوية بالاعتماد",
  RESOLVED_REJECTED: "تمت التسوية بالرفض",
};

export const TEAM_ROLE_LABELS: Record<TeamRole, string> = {
  TEAM_OWNER: "مالك الفريق",
  TEAM_ADMIN: "مشرف فريق",
  VOLUNTEER: "عضو متطوع",
};

export const ACADEMIC_ROLE_LABELS: Record<string, string> = {
  LEAD: "قائد بحثي",
  ADVISOR: "مشرف أكاديمي",
  MEMBER: "عضو",
};

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  PENDING: "قيد المراجعة",
  APPROVED: "مقبول",
  REJECTED: "مرفوض",
};

export const WEEKDAY_LABELS_AR = [
  "الأحد",
  "الإثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
  "السبت",
] as const;

export function getTaskStatusLabel(status: string): string {
  return TASK_STATUS_LABELS[status as TaskStatus] ?? "غير محدد";
}

export function getTaskStatusStyle(status: string): string {
  return (
    TASK_STATUS_STYLES[status as TaskStatus] ??
    "bg-slate-100 text-[#475569] border border-[#E2E8F0]"
  );
}

export function getTaskPriorityLabel(priority: string): string {
  return TASK_PRIORITY_LABELS[priority as TaskPriority] ?? "متوسطة";
}

export function getTaskPriorityStyle(priority: string): string {
  return (
    TASK_PRIORITY_STYLES[priority as TaskPriority] ??
    "bg-slate-100 text-[#475569] border border-[#E2E8F0]"
  );
}

export function getTeamRoleLabel(role: string): string {
  return TEAM_ROLE_LABELS[role as TeamRole] ?? "عضو";
}

export function getAcademicRoleLabel(role: string): string {
  return ACADEMIC_ROLE_LABELS[role] ?? "عضو";
}

export function getApplicationStatusLabel(status: string): string {
  return APPLICATION_STATUS_LABELS[status as ApplicationStatus] ?? "قيد المراجعة";
}

export function formatArabicDate(dateInput?: string | Date | null): string {
  if (!dateInput) return "—";
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("ar-EG", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatArabicMonthYear(month: number, year: number): string {
  const safeMonth = Math.min(Math.max(month, 1), 12);
  const d = new Date(Date.UTC(year, safeMonth - 1, 15));
  return d.toLocaleDateString("ar-EG", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
