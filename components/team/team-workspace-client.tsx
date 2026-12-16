"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  Users,
  Layers,
  UserPlus,
  Search,
  Edit2,
  Trash2,
  Plus,
  AlertCircle,
  CheckCircle2,
  Clock,
  Sparkles,
  FileText,
  Crown,
  ShieldCheck,
  Shield,
  Lock,
  X,
} from "lucide-react";
import { TeamRole } from "@prisma/client";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  addMemberToTeam,
  updateTeamMemberDetails,
  removeTeamMember,
} from "@/lib/actions/team-management";
import {
  createTeamDepartment,
  deleteTeamDepartment,
} from "@/lib/actions/departments";
import { ApplicationsManager } from "@/components/teams/applications-manager";
import { getTeamRoleLabel } from "@/lib/arabic-labels";
import {
  ALL_TEAM_PERMISSIONS,
  countEnabledPermissions,
  EMPTY_TEAM_PERMISSIONS,
  TEAM_PERMISSION_KEYS,
  TEAM_PERMISSION_META,
  TEAM_PERMISSION_PRESETS,
  type TeamPermissionKey,
  type TeamPermissions,
} from "@/lib/team-permissions";

export interface TeamMemberRow {
  id: string;
  userId: string;
  role: TeamRole;
  permissions: TeamPermissions;
  academicRole: string;
  customTitle: string | null;
  departmentId: string | null;
  departmentName: string | null;
  activeTasksCount: number;
  user: {
    id: string;
    name: string | null;
    email: string;
    avatarUrl: string | null;
    totalVerifiedHours: number;
    xp: number;
    busyUntil: string | null;
  };
}

export interface TeamDepartmentRow {
  id: string;
  name: string;
  membersCount: number;
}

interface TeamWorkspaceClientProps {
  teamId: string;
  teamName: string;
  teamSlug?: string;
  callerRole: TeamRole;
  callerIsTeamOwner: boolean;
  callerPermissions: TeamPermissions;
  initialMembers: TeamMemberRow[];
  initialDepartments: TeamDepartmentRow[];
}

export function TeamWorkspaceClient({
  teamId,
  teamName,
  teamSlug,
  callerIsTeamOwner,
  callerPermissions,
  initialMembers,
  initialDepartments,
}: TeamWorkspaceClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("members");
  const [searchQuery, setSearchQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const canManageMembers =
    callerIsTeamOwner || callerPermissions.canManageMembers;
  const canManageRoles = callerIsTeamOwner || callerPermissions.canManageRoles;
  const canAssignTitles =
    callerIsTeamOwner || callerPermissions.canAssignTitles;

  // Add Member Dialog
  const [addOpen, setAddOpen] = useState(false);
  const [addEmail, setAddEmail] = useState("");
  const [addRole, setAddRole] = useState<TeamRole>(TeamRole.VOLUNTEER);
  const [addDeptId, setAddDeptId] = useState("");
  const [addTitle, setAddTitle] = useState("");
  const [addSubmitting, setAddSubmitting] = useState(false);

  // Edit Role, Permissions & Custom Title Modal
  const [editingMember, setEditingMember] = useState<TeamMemberRow | null>(
    null
  );
  const [editRole, setEditRole] = useState<TeamRole>(TeamRole.VOLUNTEER);
  const [editPermissions, setEditPermissions] = useState<TeamPermissions>({
    ...EMPTY_TEAM_PERMISSIONS,
  });
  const [editDeptId, setEditDeptId] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const [editSubmitting, setEditSubmitting] = useState(false);

  // Department creation
  const [newDeptName, setNewDeptName] = useState("");
  const [deptSubmitting, setDeptSubmitting] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialMembers.filter((m) => {
      const matchesDept =
        deptFilter === "ALL" || m.departmentId === deptFilter;
      const matchesSearch =
        !q ||
        (m.user.name || "").toLowerCase().includes(q) ||
        m.user.email.toLowerCase().includes(q) ||
        (m.customTitle || "").toLowerCase().includes(q);
      return matchesDept && matchesSearch;
    });
  }, [initialMembers, searchQuery, deptFilter]);

  const showNotice = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3500);
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addEmail.trim()) return;
    setAddSubmitting(true);
    setErrorMsg(null);
    const res = await addMemberToTeam({
      teamId,
      email: addEmail.trim(),
      role: addRole,
      departmentId: addDeptId || null,
      customTitle: addTitle.trim() || undefined,
    });
    setAddSubmitting(false);
    if (!res.success) {
      setErrorMsg(res.error || "تعذر إضافة العضو إلى الفريق.");
      return;
    }
    setAddOpen(false);
    setAddEmail("");
    setAddDeptId("");
    setAddTitle("");
    setAddRole(TeamRole.VOLUNTEER);
    showNotice("تمت إضافة العضو إلى الفريق بنجاح.");
    router.refresh();
  };

  const openEditDialog = (m: TeamMemberRow) => {
    setEditingMember(m);
    setEditRole(m.role);
    setEditPermissions(
      m.role === TeamRole.TEAM_OWNER
        ? { ...ALL_TEAM_PERMISSIONS }
        : { ...m.permissions }
    );
    setEditDeptId(m.departmentId || "");
    setEditTitle(m.customTitle || "");
    setEditError(null);
    setErrorMsg(null);
  };

  const applyPreset = (presetPermissions: TeamPermissions) => {
    const next: TeamPermissions = { ...EMPTY_TEAM_PERMISSIONS };
    for (const key of TEAM_PERMISSION_KEYS) {
      if (callerIsTeamOwner || callerPermissions[key]) {
        next[key] = presetPermissions[key];
      } else {
        next[key] = editPermissions[key];
      }
    }
    setEditPermissions(next);
  };

  const togglePermission = (key: TeamPermissionKey) => {
    if (!callerIsTeamOwner && !callerPermissions[key]) return;
    setEditPermissions((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    setEditSubmitting(true);
    setEditError(null);
    setErrorMsg(null);

    const payload: {
      role?: TeamRole;
      permissions?: Partial<TeamPermissions>;
      departmentId?: string | null;
      customTitle?: string | null;
    } = {};

    if (canManageMembers) {
      payload.departmentId = editDeptId || null;
    }
    if (canAssignTitles) {
      payload.customTitle = editTitle.trim() || null;
    }
    if (canManageRoles && editingMember.role !== TeamRole.TEAM_OWNER) {
      payload.role = editRole;
      if (editRole === TeamRole.TEAM_ADMIN) {
        payload.permissions = editPermissions;
      }
    }

    const res = await updateTeamMemberDetails(editingMember.id, payload);
    setEditSubmitting(false);

    if (!res.success) {
      setEditError(res.error || "تعذر تحديث بيانات العضو.");
      return;
    }

    setEditingMember(null);
    showNotice("تم تحديث الرتبة والصلاحيات واللقب بنجاح.");
    router.refresh();
  };

  const handleRemoveMember = async (member: TeamMemberRow) => {
    setRemovingId(member.id);
    setErrorMsg(null);
    const res = await removeTeamMember(member.id);
    setRemovingId(null);
    if (!res.success) {
      setErrorMsg(res.error || "تعذر إزالة العضو من الفريق.");
      return;
    }
    showNotice("تمت إزالة العضو من الفريق.");
    router.refresh();
  };

  const handleCreateDept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeptName.trim()) return;
    setDeptSubmitting(true);
    setErrorMsg(null);
    const res = await createTeamDepartment(teamId, newDeptName.trim());
    setDeptSubmitting(false);
    if (!res.success) {
      setErrorMsg(res.error || "تعذر إنشاء القسم.");
      return;
    }
    setNewDeptName("");
    showNotice("تم إنشاء القسم الجديد بنجاح.");
    router.refresh();
  };

  const handleDeleteDept = async (deptId: string) => {
    setRemovingId(deptId);
    setErrorMsg(null);
    const res = await deleteTeamDepartment(deptId);
    setRemovingId(null);
    if (!res.success) {
      setErrorMsg(res.error || "تعذر حذف القسم.");
      return;
    }
    showNotice("تم حذف القسم بنجاح.");
    router.refresh();
  };

  const renderRoleBadge = (member: TeamMemberRow) => {
    if (member.role === TeamRole.TEAM_OWNER) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
          <Crown className="h-3 w-3 text-amber-600" />
          <span>{getTeamRoleLabel(member.role)}</span>
        </span>
      );
    }
    if (member.role === TeamRole.TEAM_ADMIN) {
      const enabledCount = countEnabledPermissions(member.permissions);
      return (
        <div className="inline-flex flex-col items-center gap-0.5">
          <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold bg-[#F0FDFA] text-[#0D9488] border border-[#CCFBF1]">
            <ShieldCheck className="h-3 w-3 text-[#0D9488]" />
            <span>{getTeamRoleLabel(member.role)}</span>
          </span>
          <span className="text-[10px] font-semibold text-[#475569] tabular-nums">
            {enabledCount} / 8 صلاحيات
          </span>
        </div>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold bg-slate-100 text-[#475569] border border-[#E2E8F0]">
        <span>{getTeamRoleLabel(member.role)}</span>
      </span>
    );
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A]">
            الفريق والأقسام • {teamName}
          </h1>
          <p className="text-xs sm:text-sm text-[#475569]">
            إدارة الأعضاء، الرتب والصلاحيات الدقيقة، الألقاب التخصصية، وطلبات
            الانضمام الجديدة.
          </p>
        </div>

        {canManageMembers && (
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0F766E] transition-colors shadow-xs shrink-0 cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            <span>إضافة عضو للفريق</span>
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="font-bold underline cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Unified Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <div className="overflow-x-auto pb-1">
          <TabsList className="w-max min-w-full sm:min-w-0">
            <TabsTrigger value="members">
              <Users className="h-4 w-4" />
              <span>الأعضاء</span>
              <span className="rounded-full bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 text-[10px] font-bold text-[#475569] tabular-nums">
                {initialMembers.length}
              </span>
            </TabsTrigger>

            <TabsTrigger value="departments">
              <Layers className="h-4 w-4" />
              <span>الأقسام</span>
              <span className="rounded-full bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 text-[10px] font-bold text-[#475569] tabular-nums">
                {initialDepartments.length}
              </span>
            </TabsTrigger>

            <TabsTrigger value="applications">
              <FileText className="h-4 w-4" />
              <span>طلبات الانضمام</span>
            </TabsTrigger>
          </TabsList>
        </div>

        {/* TAB 1: MEMBERS */}
        <TabsContent value="members" className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between p-3.5 rounded-2xl bg-white border border-[#E2E8F0] shadow-xs">
            <div className="relative w-full sm:w-80">
              <Search className="absolute start-3 top-2.5 h-4 w-4 text-[#475569]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث بالاسم أو البريد أو اللقب الوظيفي..."
                className="w-full rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] ps-9 pe-3 py-2 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            {initialDepartments.length > 0 && (
              <div className="flex items-center gap-2">
                <label
                  htmlFor="team-dept-filter"
                  className="text-xs font-medium text-[#475569] whitespace-nowrap"
                >
                  القسم:
                </label>
                <select
                  id="team-dept-filter"
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                  className="flex-1 sm:flex-none rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2 text-xs font-medium text-[#0F172A] focus:outline-none focus:border-[#0D9488]"
                >
                  <option value="ALL">جميع الأقسام</option>
                  {initialDepartments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {filteredMembers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center text-xs text-[#64748B]">
              لا يوجد أعضاء مطابقون لمعايير البحث الحالية.
            </div>
          ) : (
            <>
              {/* Mobile Stacked Cards (< md) */}
              <div className="md:hidden space-y-3">
                {filteredMembers.map((member) => {
                  const canEditAny =
                    canManageMembers || canManageRoles || canAssignTitles;
                  const canRemove =
                    canManageMembers && member.role !== TeamRole.TEAM_OWNER;

                  return (
                    <div
                      key={member.id}
                      className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F0FDFA] border border-[#CCFBF1] font-bold text-[#0D9488] text-sm">
                            {(member.user.name || member.user.email)
                              .trim()
                              .charAt(0)}
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h3 className="font-bold text-sm text-[#0F172A] truncate">
                                {member.user.name || "عضو الفريق"}
                              </h3>
                              {member.customTitle && (
                                <span className="rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-2 py-0.5 text-[10px] font-bold text-[#0D9488]">
                                  {member.customTitle}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#475569] truncate">
                              {member.user.email}
                            </p>
                          </div>
                        </div>
                        <div className="shrink-0">
                          {renderRoleBadge(member)}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#475569]">
                        <span className="px-2 py-0.5 rounded-md bg-[#F8FAFC] border border-[#E2E8F0]">
                          القسم: {member.departmentName || "عام"}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] tabular-nums">
                          المهام النشطة: {member.activeTasksCount}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="h-3 w-3 text-[#0D9488]" />
                          {member.user.totalVerifiedHours} س
                        </span>
                      </div>

                      {(canEditAny || canRemove) && (
                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
                          {canEditAny && (
                            <button
                              type="button"
                              onClick={() => openEditDialog(member)}
                              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#0F172A] hover:border-[#0D9488] hover:text-[#0D9488] cursor-pointer"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                              <span>الرتبة والصلاحيات واللقب</span>
                            </button>
                          )}
                          {canRemove && (
                            <button
                              type="button"
                              disabled={removingId === member.id}
                              onClick={() => handleRemoveMember(member)}
                              className="min-h-[40px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 disabled:opacity-50 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>إزالة</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Desktop / Tablet Data Table (md+) */}
              <div className="hidden md:block rounded-2xl border border-[#E2E8F0] bg-white shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-[#E2E8F0] text-start text-xs">
                    <thead className="bg-[#F8FAFC] text-[#475569] font-bold">
                      <tr>
                        <th className="px-4 py-3">العضو واللقب</th>
                        <th className="px-4 py-3">القسم</th>
                        <th className="px-4 py-3 text-center">الرتبة والصلاحيات</th>
                        <th className="px-4 py-3 text-center">المهام النشطة</th>
                        <th className="px-4 py-3 text-center">الإنجاز</th>
                        <th className="px-4 py-3 text-end">إدارة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {filteredMembers.map((member) => {
                        const canEditAny =
                          canManageMembers || canManageRoles || canAssignTitles;
                        const canRemove =
                          canManageMembers &&
                          member.role !== TeamRole.TEAM_OWNER;

                        return (
                          <tr
                            key={member.id}
                            className="hover:bg-[#F8FAFC] transition-colors"
                          >
                            <td className="px-4 py-3.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-bold text-[#0F172A]">
                                  {member.user.name || "عضو الفريق"}
                                </p>
                                {member.customTitle && (
                                  <span className="inline-block rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-2 py-0.5 text-[10px] font-bold text-[#0D9488]">
                                    {member.customTitle}
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-[#64748B] mt-0.5">
                                {member.user.email}
                              </p>
                            </td>

                            <td className="px-4 py-3.5">
                              <span className="inline-block rounded-md bg-[#F8FAFC] border border-[#E2E8F0] px-2.5 py-0.5 text-[11px] font-medium text-[#0F172A]">
                                {member.departmentName || "عام"}
                              </span>
                            </td>

                            <td className="px-4 py-3.5 text-center whitespace-nowrap">
                              {renderRoleBadge(member)}
                            </td>

                            <td className="px-4 py-3.5 text-center tabular-nums font-bold text-[#0F172A]">
                              {member.activeTasksCount}
                            </td>

                            <td className="px-4 py-3.5 text-center whitespace-nowrap">
                              <span className="block font-bold text-[#0F172A] tabular-nums">
                                {member.user.totalVerifiedHours} س
                              </span>
                              <span className="inline-flex items-center gap-0.5 text-[11px] text-[#0D9488] font-semibold tabular-nums">
                                <Sparkles className="h-3 w-3" />
                                {member.user.xp} نقطة
                              </span>
                            </td>

                            <td className="px-4 py-3.5 text-end whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                {canEditAny && (
                                  <button
                                    type="button"
                                    onClick={() => openEditDialog(member)}
                                    className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:border-[#0D9488] hover:text-[#0D9488] text-xs font-semibold text-[#0F172A] cursor-pointer"
                                  >
                                    تعديل الصلاحيات واللقب
                                  </button>
                                )}
                                {canRemove && (
                                  <button
                                    type="button"
                                    disabled={removingId === member.id}
                                    onClick={() => handleRemoveMember(member)}
                                    className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 disabled:opacity-50 cursor-pointer"
                                  >
                                    إزالة
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </TabsContent>

        {/* TAB 2: DEPARTMENTS */}
        <TabsContent value="departments" className="space-y-4">
          {canManageMembers && (
            <form
              onSubmit={handleCreateDept}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs flex flex-col sm:flex-row gap-3"
            >
              <input
                type="text"
                value={newDeptName}
                onChange={(e) => setNewDeptName(e.target.value)}
                placeholder="اسم القسم الجديد (مثال: الإعلام، اللوجستيات، الأبحاث...)"
                className="flex-1 min-h-[42px] rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#0D9488]"
                required
              />
              <button
                type="submit"
                disabled={deptSubmitting}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] px-5 py-2 text-xs font-bold text-white disabled:opacity-50 cursor-pointer shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>{deptSubmitting ? "جارٍ الإضافة..." : "إنشاء القسم"}</span>
              </button>
            </form>
          )}

          {initialDepartments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center text-xs text-[#64748B]">
              لم تُنشأ أقسام بعد. أضف أقسام فريقك لتسهيل التوزيع الذكي للمهام.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {initialDepartments.map((dept) => (
                <div
                  key={dept.id}
                  className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488]">
                      <Layers className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#0F172A] truncate">
                        {dept.name}
                      </h3>
                      <p className="text-xs text-[#475569] tabular-nums">
                        {dept.membersCount} عضو
                      </p>
                    </div>
                  </div>

                  {canManageMembers && (
                    <button
                      type="button"
                      disabled={removingId === dept.id}
                      onClick={() => handleDeleteDept(dept.id)}
                      aria-label={`حذف قسم ${dept.name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* TAB 3: APPLICATIONS */}
        <TabsContent value="applications">
          <ApplicationsManager teamId={teamId} teamSlug={teamSlug} />
        </TabsContent>
      </Tabs>

      {/* Add Member Radix Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>إضافة عضو جديد إلى الفريق</DialogTitle>
            <DialogDescription>
              أدخل البريد الإلكتروني المسجل للعضو وحدد رتبته وقسمه.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddMember} className="space-y-4">
            <div>
              <label
                htmlFor="add-member-email"
                className="block text-xs font-semibold text-[#0F172A] mb-1.5"
              >
                البريد الإلكتروني *
              </label>
              <input
                id="add-member-email"
                type="email"
                required
                dir="ltr"
                value={addEmail}
                onChange={(e) => setAddEmail(e.target.value)}
                placeholder="member@example.com"
                className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="add-member-role"
                  className="block text-xs font-semibold text-[#0F172A] mb-1.5"
                >
                  الرتبة
                </label>
                <select
                  id="add-member-role"
                  value={addRole}
                  disabled={!canManageRoles}
                  onChange={(e) => setAddRole(e.target.value as TeamRole)}
                  className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] px-3 py-2 text-xs bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488] disabled:bg-[#F8FAFC]"
                >
                  <option value={TeamRole.VOLUNTEER}>عضو متطوع</option>
                  {canManageRoles && (
                    <option value={TeamRole.TEAM_ADMIN}>مشرف فريق</option>
                  )}
                </select>
              </div>

              <div>
                <label
                  htmlFor="add-member-dept"
                  className="block text-xs font-semibold text-[#0F172A] mb-1.5"
                >
                  القسم
                </label>
                <select
                  id="add-member-dept"
                  value={addDeptId}
                  onChange={(e) => setAddDeptId(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] px-3 py-2 text-xs bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                >
                  <option value="">عام (بدون قسم)</option>
                  {initialDepartments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {canAssignTitles && (
              <div>
                <label
                  htmlFor="add-member-title"
                  className="block text-xs font-semibold text-[#0F172A] mb-1.5"
                >
                  اللقب أو المسمى المخصص (اختياري)
                </label>
                <input
                  id="add-member-title"
                  type="text"
                  maxLength={80}
                  value={addTitle}
                  onChange={(e) => setAddTitle(e.target.value)}
                  placeholder="مثال: رئيس قسم التصميم، باحث أول، عضو مؤسس..."
                  className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>
            )}

            <DialogFooter>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs font-semibold text-[#475569] cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={addSubmitting}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                {addSubmitting ? "جارٍ الإضافة..." : "إضافة العضو"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Responsive Radix Dialog / Bottom Sheet: Role, Granular Permissions & Custom Title */}
      <DialogPrimitive.Root
        open={Boolean(editingMember)}
        onOpenChange={(open) => {
          if (!open) setEditingMember(null);
        }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px]" />
          <DialogPrimitive.Content
            dir="rtl"
            className={cn(
              "fixed z-50 flex flex-col bg-white text-[#0F172A] shadow-2xl outline-none border-[#E2E8F0]",
              "inset-x-0 bottom-0 max-h-[92dvh] w-full rounded-t-3xl border-t",
              "sm:inset-auto sm:left-1/2 sm:top-1/2 sm:h-auto sm:max-h-[90vh] sm:w-[calc(100%-2rem)] sm:max-w-2xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border"
            )}
          >
            {/* Mobile Grabber */}
            <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
              <span className="h-1.5 w-12 rounded-full bg-slate-300" />
            </div>

            {/* Sticky Modal Header */}
            <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4">
              <div className="min-w-0">
                <DialogPrimitive.Title className="text-sm sm:text-base font-bold text-[#0F172A] flex items-center gap-2">
                  <Shield className="h-4 w-4 text-[#0D9488] shrink-0" />
                  <span>تعديل الرتبة والصلاحيات واللقب</span>
                </DialogPrimitive.Title>
                <p className="text-xs text-[#475569] truncate mt-0.5">
                  {editingMember?.user.name || editingMember?.user.email} •{" "}
                  {editingMember ? getTeamRoleLabel(editingMember.role) : ""}
                </p>
              </div>
              <DialogPrimitive.Close
                type="button"
                aria-label="إغلاق"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </DialogPrimitive.Close>
            </div>

            {/* Scrollable Body */}
            <form
              onSubmit={handleSaveEdit}
              className="flex-1 overflow-y-auto px-5 py-4 space-y-5"
            >
              {editError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                  <span>{editError}</span>
                </div>
              )}

              {/* Title & Department */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="edit-member-title"
                    className="block text-xs font-bold text-[#0F172A] mb-1.5"
                  >
                    اللقب أو المسمى المخصص
                  </label>
                  <input
                    id="edit-member-title"
                    type="text"
                    maxLength={80}
                    disabled={!canAssignTitles}
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    placeholder="مثال: رئيس قسم التصميم، باحث أول، عضو مؤسس"
                    className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488] disabled:bg-[#F8FAFC] disabled:text-[#94A3B8]"
                  />
                  {!canAssignTitles && (
                    <span className="text-[10px] text-[#64748B] mt-1 block">
                      يتطلب صلاحية «تعيين الألقاب المخصصة».
                    </span>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="edit-member-dept"
                    className="block text-xs font-bold text-[#0F172A] mb-1.5"
                  >
                    القسم التخصصي
                  </label>
                  <select
                    id="edit-member-dept"
                    disabled={!canManageMembers}
                    value={editDeptId}
                    onChange={(e) => setEditDeptId(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] px-3 py-2 text-xs bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488] disabled:bg-[#F8FAFC] disabled:text-[#94A3B8]"
                  >
                    <option value="">عام (بدون قسم)</option>
                    {initialDepartments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Role Selection */}
              <div className="space-y-2 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <label
                  htmlFor="edit-member-role"
                  className="block text-xs font-bold text-[#0F172A]"
                >
                  رتبة العضو في الفريق
                </label>

                {editingMember?.role === TeamRole.TEAM_OWNER ? (
                  <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-800">
                    <Crown className="h-4 w-4 text-amber-600 shrink-0" />
                    <span>
                      مالك الفريق يمتلك كافة الصلاحيات بشكل دائم ولا يمكن تخفيض
                      رتبته.
                    </span>
                  </div>
                ) : (
                  <>
                    <select
                      id="edit-member-role"
                      disabled={!canManageRoles}
                      value={editRole}
                      onChange={(e) => setEditRole(e.target.value as TeamRole)}
                      className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] px-3 py-2 text-xs bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488] disabled:bg-slate-100 disabled:text-[#94A3B8]"
                    >
                      <option value={TeamRole.VOLUNTEER}>عضو متطوع</option>
                      <option value={TeamRole.TEAM_ADMIN}>
                        مشرف فريق (بصلاحيات محددة)
                      </option>
                    </select>
                    {!canManageRoles && (
                      <span className="text-[11px] text-[#64748B] block">
                        لا تملك صلاحية تعديل الرتب والصلاحيات.
                      </span>
                    )}
                  </>
                )}
              </div>

              {/* Granular Permissions Matrix (only for TEAM_ADMIN) */}
              {editingMember?.role !== TeamRole.TEAM_OWNER &&
                editRole === TeamRole.TEAM_ADMIN && (
                  <div className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#0F172A]">
                          قوالب الصلاحيات الجاهزة
                        </span>
                        <span className="text-[11px] font-bold text-[#0D9488] bg-[#F0FDFA] border border-[#CCFBF1] px-2.5 py-0.5 rounded-full tabular-nums">
                          {countEnabledPermissions(editPermissions)} / 8 مفعّلة
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {TEAM_PERMISSION_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            disabled={!canManageRoles}
                            onClick={() => applyPreset(preset.permissions)}
                            title={preset.description}
                            className="min-h-[36px] rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#0D9488] hover:bg-[#F0FDFA] hover:text-[#0D9488] px-3 py-1.5 text-xs font-bold text-[#0F172A] transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="divide-y divide-[#E2E8F0] border-t border-[#E2E8F0]">
                      {TEAM_PERMISSION_META.map((perm) => {
                        const checked = editPermissions[perm.key] === true;
                        const callerAllowed =
                          callerIsTeamOwner || callerPermissions[perm.key];
                        const disabled = !canManageRoles || !callerAllowed;

                        return (
                          <div
                            key={perm.key}
                            className="py-3 flex items-center justify-between gap-4"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-[#0F172A]">
                                  {perm.label}
                                </span>
                                {!callerAllowed && (
                                  <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#64748B]">
                                    <Lock className="h-3 w-3" />
                                    <span>غير متاحة في صلاحياتك</span>
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-[#475569] leading-relaxed">
                                {perm.description}
                              </p>
                            </div>

                            <button
                              type="button"
                              role="switch"
                              aria-checked={checked}
                              disabled={disabled}
                              onClick={() => togglePermission(perm.key)}
                              className={cn(
                                "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer",
                                checked ? "bg-[#0D9488]" : "bg-[#CBD5E1]"
                              )}
                            >
                              <span
                                className={cn(
                                  "pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform",
                                  checked
                                    ? "-translate-x-6"
                                    : "-translate-x-1"
                                )}
                              />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

              {/* Footer */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs font-semibold text-[#475569] cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={editSubmitting}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  {editSubmitting ? "جارٍ الحفظ..." : "حفظ التغييرات"}
                </button>
              </div>
            </form>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
}
