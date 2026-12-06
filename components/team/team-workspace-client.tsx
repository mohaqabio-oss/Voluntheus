"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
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
} from "lucide-react";
import { TeamRole } from "@prisma/client";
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

export interface TeamMemberRow {
  id: string;
  userId: string;
  role: TeamRole;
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
  initialMembers: TeamMemberRow[];
  initialDepartments: TeamDepartmentRow[];
}

export function TeamWorkspaceClient({
  teamId,
  teamName,
  teamSlug,
  initialMembers,
  initialDepartments,
}: TeamWorkspaceClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("members");
  const [searchQuery, setSearchQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Add Member Dialog
  const [addOpen, setAddOpen] = useState(false);
  const [addEmail, setAddEmail] = useState("");
  const [addRole, setAddRole] = useState<TeamRole>(TeamRole.VOLUNTEER);
  const [addDeptId, setAddDeptId] = useState("");
  const [addTitle, setAddTitle] = useState("");
  const [addSubmitting, setAddSubmitting] = useState(false);

  // Edit Member Dialog
  const [editingMember, setEditingMember] = useState<TeamMemberRow | null>(
    null
  );
  const [editRole, setEditRole] = useState<TeamRole>(TeamRole.VOLUNTEER);
  const [editDeptId, setEditDeptId] = useState("");
  const [editTitle, setEditTitle] = useState("");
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
    setEditDeptId(m.departmentId || "");
    setEditTitle(m.customTitle || "");
    setErrorMsg(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    setEditSubmitting(true);
    setErrorMsg(null);
    const res = await updateTeamMemberDetails(editingMember.id, {
      role: editRole,
      departmentId: editDeptId || null,
      customTitle: editTitle.trim() || null,
    });
    setEditSubmitting(false);
    if (!res.success) {
      setErrorMsg(res.error || "تعذر تحديث بيانات العضو.");
      return;
    }
    setEditingMember(null);
    showNotice("تم تحديث بيانات العضو بنجاح.");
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

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A]">
            الفريق والأقسام • {teamName}
          </h1>
          <p className="text-xs sm:text-sm text-[#475569]">
            إدارة الأعضاء، تنظيم الأقسام التخصصية، ومراجعة طلبات الانضمام
            الجديدة.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0F766E] transition-colors shadow-xs shrink-0 cursor-pointer"
        >
          <UserPlus className="h-4 w-4" />
          <span>إضافة عضو للفريق</span>
        </button>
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
                placeholder="بحث بالاسم أو البريد أو المسمى الوظيفي..."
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
                {filteredMembers.map((member) => (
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
                        <div className="min-w-0">
                          <h3 className="font-bold text-sm text-[#0F172A] truncate">
                            {member.user.name || "عضو الفريق"}
                          </h3>
                          <p className="text-[11px] text-[#475569] truncate">
                            {member.user.email}
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488] shrink-0">
                        {getTeamRoleLabel(member.role)}
                      </span>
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

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
                      <button
                        type="button"
                        onClick={() => openEditDialog(member)}
                        className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#0F172A] cursor-pointer"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                        <span>تعديل</span>
                      </button>
                      <button
                        type="button"
                        disabled={removingId === member.id}
                        onClick={() => handleRemoveMember(member)}
                        className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>إزالة</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop / Tablet Data Table (md+) */}
              <div className="hidden md:block rounded-2xl border border-[#E2E8F0] bg-white shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-[#E2E8F0] text-start text-xs">
                    <thead className="bg-[#F8FAFC] text-[#475569] font-bold">
                      <tr>
                        <th className="px-4 py-3">العضو</th>
                        <th className="px-4 py-3">القسم والمسمى</th>
                        <th className="px-4 py-3 text-center">الصلاحية</th>
                        <th className="px-4 py-3 text-center">المهام النشطة</th>
                        <th className="px-4 py-3 text-center">الإنجاز</th>
                        <th className="px-4 py-3 text-end">إدارة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {filteredMembers.map((member) => (
                        <tr
                          key={member.id}
                          className="hover:bg-[#F8FAFC] transition-colors"
                        >
                          <td className="px-4 py-3.5">
                            <p className="font-bold text-[#0F172A]">
                              {member.user.name || "عضو الفريق"}
                            </p>
                            <p className="text-[11px] text-[#64748B]">
                              {member.user.email}
                            </p>
                          </td>

                          <td className="px-4 py-3.5">
                            <span className="inline-block rounded-md bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 text-[11px] font-medium text-[#0F172A]">
                              {member.departmentName || "عام"}
                            </span>
                            {member.customTitle && (
                              <span className="block text-[11px] text-[#475569] mt-0.5">
                                {member.customTitle}
                              </span>
                            )}
                          </td>

                          <td className="px-4 py-3.5 text-center whitespace-nowrap">
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                member.role === TeamRole.TEAM_ADMIN
                                  ? "bg-[#F0FDFA] text-[#0D9488] border border-[#CCFBF1]"
                                  : "bg-slate-100 text-[#475569] border border-[#E2E8F0]"
                              }`}
                            >
                              {getTeamRoleLabel(member.role)}
                            </span>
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
                              <button
                                type="button"
                                onClick={() => openEditDialog(member)}
                                className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:border-[#0D9488] hover:text-[#0D9488] text-xs font-semibold text-[#0F172A] cursor-pointer"
                              >
                                تعديل
                              </button>
                              <button
                                type="button"
                                disabled={removingId === member.id}
                                onClick={() => handleRemoveMember(member)}
                                className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 disabled:opacity-50 cursor-pointer"
                              >
                                إزالة
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </TabsContent>

        {/* TAB 2: DEPARTMENTS */}
        <TabsContent value="departments" className="space-y-4">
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

                  <button
                    type="button"
                    disabled={removingId === dept.id}
                    onClick={() => handleDeleteDept(dept.id)}
                    aria-label={`حذف قسم ${dept.name}`}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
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
              أدخل البريد الإلكتروني المسجل للعضو وحدد صلاحيته وقسمه.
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
                  الصلاحية
                </label>
                <select
                  id="add-member-role"
                  value={addRole}
                  onChange={(e) => setAddRole(e.target.value as TeamRole)}
                  className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] px-3 py-2 text-xs bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                >
                  <option value={TeamRole.VOLUNTEER}>عضو متطوع</option>
                  <option value={TeamRole.TEAM_ADMIN}>قائد فريق</option>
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

            <div>
              <label
                htmlFor="add-member-title"
                className="block text-xs font-semibold text-[#0F172A] mb-1.5"
              >
                المسمى داخل الفريق (اختياري)
              </label>
              <input
                id="add-member-title"
                type="text"
                value={addTitle}
                onChange={(e) => setAddTitle(e.target.value)}
                placeholder="مثال: منسق ميداني، مصمم جرافيك..."
                className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>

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

      {/* Edit Member Radix Dialog */}
      <Dialog
        open={Boolean(editingMember)}
        onOpenChange={(open) => {
          if (!open) setEditingMember(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>تعديل بيانات العضو</DialogTitle>
            <DialogDescription>
              {editingMember?.user.name || editingMember?.user.email}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="edit-member-role"
                  className="block text-xs font-semibold text-[#0F172A] mb-1.5"
                >
                  الصلاحية
                </label>
                <select
                  id="edit-member-role"
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value as TeamRole)}
                  className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] px-3 py-2 text-xs bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                >
                  <option value={TeamRole.VOLUNTEER}>عضو متطوع</option>
                  <option value={TeamRole.TEAM_ADMIN}>قائد فريق</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="edit-member-dept"
                  className="block text-xs font-semibold text-[#0F172A] mb-1.5"
                >
                  القسم
                </label>
                <select
                  id="edit-member-dept"
                  value={editDeptId}
                  onChange={(e) => setEditDeptId(e.target.value)}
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

            <div>
              <label
                htmlFor="edit-member-title"
                className="block text-xs font-semibold text-[#0F172A] mb-1.5"
              >
                المسمى داخل الفريق
              </label>
              <input
                id="edit-member-title"
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder="مثال: قائد محور التوثيق"
                className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>

            <DialogFooter>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs font-semibold text-[#475569] cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={editSubmitting}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                {editSubmitting ? "جارٍ الحفظ..." : "حفظ التغييرات"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
