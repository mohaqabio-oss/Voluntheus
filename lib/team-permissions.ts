export const TEAM_PERMISSION_KEYS = [
  "canCreateTasks",
  "canReviewTasks",
  "canManageMembers",
  "canManageRoles",
  "canAssignTitles",
  "canManageProjects",
  "canManageSettings",
  "canManageCollaborations",
] as const;

export type TeamPermissionKey = (typeof TEAM_PERMISSION_KEYS)[number];

export type TeamPermissions = Record<TeamPermissionKey, boolean>;

export const ALL_TEAM_PERMISSIONS: TeamPermissions = {
  canCreateTasks: true,
  canReviewTasks: true,
  canManageMembers: true,
  canManageRoles: true,
  canAssignTitles: true,
  canManageProjects: true,
  canManageSettings: true,
  canManageCollaborations: true,
};

export const EMPTY_TEAM_PERMISSIONS: TeamPermissions = {
  canCreateTasks: false,
  canReviewTasks: false,
  canManageMembers: false,
  canManageRoles: false,
  canAssignTitles: false,
  canManageProjects: false,
  canManageSettings: false,
  canManageCollaborations: false,
};

export interface TeamPermissionMeta {
  key: TeamPermissionKey;
  label: string;
  description: string;
}

export const TEAM_PERMISSION_META: TeamPermissionMeta[] = [
  {
    key: "canCreateTasks",
    label: "إنشاء وتوزيع المهام",
    description: "إنشاء المهام الجديدة وإسنادها للأعضاء وتعديل حالتها",
  },
  {
    key: "canReviewTasks",
    label: "مراجعة واعتماد المهام",
    description: "اعتماد التسليمات وطلب التعديلات وتسوية اعتراضات الساعات",
  },
  {
    key: "canManageMembers",
    label: "إدارة الأعضاء والأقسام",
    description: "إضافة وإزالة الأعضاء وإدارة الأقسام وطلبات الانضمام",
  },
  {
    key: "canManageRoles",
    label: "إدارة الرتب والصلاحيات",
    description: "ترقية الأعضاء وتعديل صلاحيات مشرفي الفريق",
  },
  {
    key: "canAssignTitles",
    label: "تعيين الألقاب المخصصة",
    description: "منح وتعديل الألقاب والمسميات الوظيفية داخل الفريق",
  },
  {
    key: "canManageProjects",
    label: "إدارة المشاريع والمبادرات",
    description: "إنشاء وتعديل وحذف مشاريع ومبادرات الفريق",
  },
  {
    key: "canManageSettings",
    label: "إدارة إعدادات الفريق",
    description: "تعديل هوية الفريق، الشعار، النقاط، والملف العام",
  },
  {
    key: "canManageCollaborations",
    label: "إدارة التعاونات والمقترحات",
    description: "إرسال ومراجعة عقود التعاون ومقترحات الأعضاء",
  },
];

export interface TeamPermissionPreset {
  id: string;
  label: string;
  description: string;
  permissions: TeamPermissions;
}

export const TEAM_PERMISSION_PRESETS: TeamPermissionPreset[] = [
  {
    id: "deputy_leader",
    label: "نائب قائد",
    description: "صلاحيات إدارية شاملة لإدارة الفريق والمهام",
    permissions: { ...ALL_TEAM_PERMISSIONS },
  },
  {
    id: "tasks_reviewer",
    label: "مسؤول مهام ومراجعة",
    description: "إنشاء المهام ومراجعة التسليمات وإدارة المشاريع",
    permissions: {
      ...EMPTY_TEAM_PERMISSIONS,
      canCreateTasks: true,
      canReviewTasks: true,
      canManageProjects: true,
    },
  },
  {
    id: "members_coordinator",
    label: "مسؤول أعضاء",
    description: "إدارة الأعضاء والأقسام وطلبات الانضمام وتعيين الألقاب",
    permissions: {
      ...EMPTY_TEAM_PERMISSIONS,
      canManageMembers: true,
      canAssignTitles: true,
    },
  },
];

export function isAdminTeamRole(role?: string | null): boolean {
  return role === "TEAM_OWNER" || role === "TEAM_ADMIN";
}

export function parseTeamPermissions(raw: unknown): TeamPermissions {
  const result: TeamPermissions = { ...EMPTY_TEAM_PERMISSIONS };
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return result;
  }
  const obj = raw as Record<string, unknown>;
  for (const key of TEAM_PERMISSION_KEYS) {
    result[key] = obj[key] === true;
  }
  return result;
}

export function getEffectiveTeamPermissions(
  role: string | null | undefined,
  isMasterAdmin: boolean,
  rawPermissions: unknown
): TeamPermissions {
  if (isMasterAdmin || role === "TEAM_OWNER") {
    return { ...ALL_TEAM_PERMISSIONS };
  }
  if (role === "TEAM_ADMIN") {
    return parseTeamPermissions(rawPermissions);
  }
  return { ...EMPTY_TEAM_PERMISSIONS };
}

export function countEnabledPermissions(perms: TeamPermissions): number {
  let count = 0;
  for (const key of TEAM_PERMISSION_KEYS) {
    if (perms[key] === true) count += 1;
  }
  return count;
}

export function getPermissionLabelAr(key: TeamPermissionKey): string {
  const found = TEAM_PERMISSION_META.find((item) => item.key === key);
  return found?.label ?? "إدارة الفريق";
}

export function calculateTaskApprovalPoints(params: {
  verifiedHours: number;
  pointsPerHour: number;
  onTimeBonusPercent: number;
  completedOnTime: boolean;
  isOpenShift: boolean;
}): {
  basePoints: number;
  onTimeBonus: number;
  openShiftBonus: number;
  totalPoints: number;
} {
  const safeHours = Math.max(0, params.verifiedHours);
  const safeRate = Math.max(0, params.pointsPerHour);
  const safePercent = Math.max(0, params.onTimeBonusPercent);

  const basePoints = Math.round(safeHours * safeRate);
  const onTimeBonus = params.completedOnTime
    ? Math.round(basePoints * (safePercent / 100))
    : 0;
  const openShiftBonus = params.isOpenShift ? 20 : 0;
  const totalPoints = Math.max(10, basePoints + onTimeBonus + openShiftBonus);

  return {
    basePoints,
    onTimeBonus,
    openShiftBonus,
    totalPoints,
  };
}
