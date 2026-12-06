import type React from "react";
import {
  LayoutDashboard,
  CheckSquare,
  ClipboardCheck,
  Users,
  Briefcase,
  UserCircle,
  Inbox,
  Settings,
} from "lucide-react";

export type RoleView = "MASTER_ADMIN" | "TEAM_ADMIN" | "VOLUNTEER";

export interface NavItem {
  id: string;
  label: string;
  shortLabel: string;
  href: string;
  icon: React.ElementType;
  matchPrefixes?: string[];
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export interface ShellTeamSummary {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  isVerified?: boolean;
}

export interface ShellUserSummary {
  id: string;
  name: string | null;
  email: string;
  avatarUrl: string | null;
  globalRole: string;
  telegramChatId: string | null;
  telegramUsername: string | null;
  portfolioSlug: string | null;
  xp: number;
  totalVerifiedHours: number;
  busyUntil: string | null;
  busyReason: string | null;
}

export interface InitialShellContext {
  role: RoleView;
  user: ShellUserSummary;
  activeTeam: ShellTeamSummary | null;
  teams: ShellTeamSummary[];
}

/**
 * Returns the consolidated 6-workspace executive navigation strictly filtered by role.
 */
export function getNavigationSections(role: RoleView): NavSection[] {
  const isTeamAdmin = role === "TEAM_ADMIN" || role === "MASTER_ADMIN";
  const isMasterAdmin = role === "MASTER_ADMIN";

  const coreItems: NavItem[] = [
    {
      id: "command-center",
      label: "مركز القيادة",
      shortLabel: "القيادة",
      href: "/dashboard",
      icon: LayoutDashboard,
      matchPrefixes: ["/dashboard"],
    },
    {
      id: "tasks",
      label: "المهام والتوزيع",
      shortLabel: "المهام",
      href: "/dashboard/tasks",
      icon: CheckSquare,
      matchPrefixes: [
        "/dashboard/tasks",
        "/dashboard/my-tasks",
        "/dashboard/open-tasks",
        "/dashboard/calendar",
      ],
    },
  ];

  if (isTeamAdmin) {
    coreItems.push(
      {
        id: "reviews",
        label: "المراجعات والاعتماد",
        shortLabel: "المراجعات",
        href: "/dashboard/reviews",
        icon: ClipboardCheck,
        matchPrefixes: ["/dashboard/reviews", "/dashboard/approvals", "/dashboard/disputes"],
      },
      {
        id: "team",
        label: "الفريق والأقسام",
        shortLabel: "الفريق",
        href: "/dashboard/team",
        icon: Users,
        matchPrefixes: [
          "/dashboard/team",
          "/dashboard/members",
          "/dashboard/departments",
          "/dashboard/workload",
        ],
      },
      {
        id: "projects",
        label: "المبادرات والمشاريع",
        shortLabel: "المبادرات",
        href: "/dashboard/projects",
        icon: Briefcase,
        matchPrefixes: [
          "/dashboard/projects",
          "/dashboard/initiatives",
          "/dashboard/collaborations",
          "/dashboard/proposals",
        ],
      }
    );
  }

  coreItems.push({
    id: "me",
    label: "سجلّي وإعداداتي",
    shortLabel: "حسابي",
    href: "/dashboard/me",
    icon: UserCircle,
    matchPrefixes: [
      "/dashboard/me",
      "/dashboard/settings",
      "/dashboard/my-applications",
      "/dashboard/my-disputes",
      "/dashboard/hall-of-fame",
    ],
  });

  const sections: NavSection[] = [
    {
      title: "مساحة العمل",
      items: coreItems,
    },
  ];

  if (isMasterAdmin) {
    sections.push({
      title: "حوكمة المنصة",
      items: [
        {
          id: "admin-inbox",
          label: "صندوق المقترحات",
          shortLabel: "المقترحات",
          href: "/master-admin/inbox",
          icon: Inbox,
          matchPrefixes: ["/master-admin/inbox"],
        },
        {
          id: "admin-settings",
          label: "إعدادات المنصة",
          shortLabel: "المنصة",
          href: "/dashboard/admin/settings",
          icon: Settings,
          matchPrefixes: ["/dashboard/admin/settings", "/dashboard/admin/cms"],
        },
      ],
    });
  }

  return sections;
}

export function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (item.href === "/dashboard") {
    return pathname === "/dashboard";
  }
  if (pathname === item.href) return true;
  if (item.matchPrefixes) {
    return item.matchPrefixes.some(
      (prefix) => prefix !== "/dashboard" && (pathname === prefix || pathname.startsWith(`${prefix}/`))
    );
  }
  return pathname.startsWith(`${item.href}/`);
}

export function getRoleLabelArabic(role: RoleView): string {
  switch (role) {
    case "MASTER_ADMIN":
      return "مدير النظام العام";
    case "TEAM_ADMIN":
      return "قائد الفريق";
    case "VOLUNTEER":
      return "عضو الفريق";
  }
}
