"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  Users,
  UserPlus,
  Shield,
  Layers,
  Award,
  Search,
  Check,
  Edit2,
  X,
  AlertCircle,
  CheckCircle2,
  Mail,
  User,
  Clock,
  ChevronDown,
  GraduationCap,
  Zap,
  Flame,
  Trophy,
  ArrowUpRight,
  ShieldAlert,
} from "lucide-react";
import { TeamRole } from "@prisma/client";
import {
  getTeamRoster,
  updateTeamMemberDetails,
  promoteTeamMemberRole,
  addMemberToTeam,
  removeTeamMember,
  type RosterMemberItem,
} from "@/lib/actions/team-management";
import {
  getTeamDepartments,
  type DepartmentItem,
} from "@/lib/actions/departments";
import { getWorkspaceContext } from "@/lib/actions/teams";
import { useDebounce } from "@/hooks/use-debounce";
import { getTerminology } from "@/lib/terminology";
import { ApplicationsManager } from "@/components/teams/applications-manager";
import { isAdminTeamRole } from "@/lib/team-permissions";

export default function TeamMembersPage() {
  const { data: session } = useSession();
  const [team, setTeam] = useState<{ id: string; name: string; slug?: string; teamType?: string } | null>(null);
  const [pageTab, setPageTab] = useState<"members" | "applications">("members");
  const [roster, setRoster] = useState<RosterMemberItem[]>([]);
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearchQuery = useDebounce(searchQuery, 300);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [promotingId, setPromotingId] = useState<string | null>(null);

  // Edit Details State
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDeptId, setEditDeptId] = useState<string>("");
  const [editRole, setEditRole] = useState<TeamRole>(TeamRole.VOLUNTEER);
  const [editAcademicRole, setEditAcademicRole] = useState<string>("MEMBER");
  const [savingId, setSavingId] = useState<string | null>(null);

  // Add Member Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addEmail, setAddEmail] = useState("");
  const [addRole, setAddRole] = useState<TeamRole>(TeamRole.VOLUNTEER);
  const [addAcademicRole, setAddAcademicRole] = useState<string>("MEMBER");
  const [addTitle, setAddTitle] = useState("");
  const [addDeptId, setAddDeptId] = useState("");
  const [addLoading, setAddLoading] = useState(false);

  const isAuthorized =
    session?.user?.globalRole === "MASTER_ADMIN" ||
    isAdminTeamRole(session?.user?.activeTeamRole);

  const terms = getTerminology(team?.teamType);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const ctxRes = await getWorkspaceContext(session?.user?.activeTeamId ?? undefined);
      let currentTeamId = ctxRes.success ? ctxRes.data?.team?.id : undefined;
      let currentTeamName = ctxRes.success ? ctxRes.data?.team?.name || "" : "";
      let currentTeamSlug = ctxRes.success ? ctxRes.data?.team?.slug || "" : "";
      let currentTeamType = ctxRes.success ? ctxRes.data?.team?.teamType || "VOLUNTEER" : "VOLUNTEER";

      if (currentTeamId) {
        const [rosterRes, deptsRes] = await Promise.all([
          getTeamRoster(currentTeamId),
          getTeamDepartments(currentTeamId),
        ]);

        if (rosterRes.success) {
          setRoster(rosterRes.data);
          if (rosterRes.data[0]?.team) {
            currentTeamType = rosterRes.data[0].team.teamType;
            if (rosterRes.data[0].team.slug) {
              currentTeamSlug = rosterRes.data[0].team.slug;
            }
          }
        } else {
          setError(rosterRes.error || "تعذر تحميل قائمة أعضاء الفريق.");
        }

        if (deptsRes.success) {
          setDepartments(deptsRes.data);
        }

        setTeam({
          id: currentTeamId,
          name: currentTeamName || "Active Organization",
          slug: currentTeamSlug,
          teamType: currentTeamType,
        });
      }
    } catch (err: any) {
      console.error("Failed to load members data:", err);
      setError(err?.message || "تعذر تحميل بيانات الأعضاء.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [session]);

  const handlePromoteRole = async (memberId: string, newRole: TeamRole, newAcademicRole?: string) => {
    setPromotingId(memberId);
    setError(null);
    setSuccess(null);

    try {
      const res = await promoteTeamMemberRole(memberId, newRole, newAcademicRole);
      if (!res.success) {
        setError(res.error || "تعذر تحديث رتبة العضو.");
      } else {
        setSuccess(res.message || "تم تحديث الرتبة بنجاح.");
        if (team) {
          const refreshed = await getTeamRoster(team.id);
          if (refreshed.success) setRoster(refreshed.data);
        }
      }
    } catch (err: any) {
      setError(err.message || "حدث خطأ غير متوقع.");
    } finally {
      setPromotingId(null);
    }
  };

  const startEditing = (member: RosterMemberItem) => {
    setEditingMemberId(member.id);
    setEditTitle(member.customTitle || "");
    setEditDeptId(member.departmentId || "");
    setEditRole(member.role);
    setEditAcademicRole(member.academicRole || "MEMBER");
  };

  const cancelEditing = () => {
    setEditingMemberId(null);
  };

  const handleSaveMember = async (memberId: string) => {
    setSavingId(memberId);
    setError(null);
    setSuccess(null);

    try {
      const res = await updateTeamMemberDetails(memberId, {
        role: editRole,
        academicRole: editAcademicRole,
        customTitle: editTitle,
        departmentId: editDeptId || null,
      });

      if (!res.success) {
        setError(res.error || "فشل تحديث بيانات العضو.");
      } else {
        setSuccess("تم تحديث بيانات العضو بنجاح.");
        setEditingMemberId(null);
        if (team) {
          const refreshed = await getTeamRoster(team.id);
          if (refreshed.success) setRoster(refreshed.data);
        }
      }
    } catch (err: any) {
      setError(err.message || "حدث خطأ غير متوقع.");
    } finally {
      setSavingId(null);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!team) return;
    setError(null);
    setSuccess(null);

    if (!addEmail.trim()) {
      setError("يرجى إدخال البريد الإلكتروني للمستخدم.");
      return;
    }

    setAddLoading(true);
    try {
      const res = await addMemberToTeam({
        teamId: team.id,
        email: addEmail,
        role: addRole,
        academicRole: addAcademicRole,
        customTitle: addTitle,
        departmentId: addDeptId || null,
      });

      if (!res.success) {
        setError(res.error || "فشل إضافة العضو إلى الفريق.");
      } else {
        setSuccess(`تمت إضافة المستخدم "${addEmail}" بنجاح.`);
        setIsAddModalOpen(false);
        setAddEmail("");
        setAddTitle("");
        setAddDeptId("");
        const refreshed = await getTeamRoster(team.id);
        if (refreshed.success) setRoster(refreshed.data);
      }
    } catch (err: any) {
      setError(err.message || "حدث خطأ غير متوقع.");
    } finally {
      setAddLoading(false);
    }
  };

  const handleRemove = async (memberId: string) => {
    if (!confirm("هل أنت متأكد من رغبتك في إزالة هذا العضو من الفريق؟")) return;
    try {
      const res = await removeTeamMember(memberId);
      if (res.success && team) {
        setSuccess("تمت إزالة العضو بنجاح.");
        const refreshed = await getTeamRoster(team.id);
        if (refreshed.success) setRoster(refreshed.data);
      } else {
        setError(res.error || "تعذر إزالة العضو.");
      }
    } catch (err: any) {
      setError(err.message || "فشل حذف العضو.");
    }
  };

  const filteredRoster = roster.filter((m) => {
    if (!debouncedSearchQuery) return true;
    const query = debouncedSearchQuery.toLowerCase();
    const nameMatch = m.user?.name?.toLowerCase().includes(query);
    const emailMatch = m.user?.email.toLowerCase().includes(query);
    const titleMatch = m.customTitle?.toLowerCase().includes(query);
    const deptMatch = m.department?.name.toLowerCase().includes(query);
    return nameMatch || emailMatch || titleMatch || deptMatch;
  });

  if (!loading && !isAuthorized) {
    return (
      <div dir="rtl" className="p-8 max-w-2xl mx-auto text-center space-y-4">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          صلاحية وصول مقتصرة على مدراء الفرق
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          هذا القسم مخصص لإدارة أعضاء الفريق وتعيين الرتب والصلاحيات، ويتطلب صلاحية مدير فريق (TEAM_ADMIN) أو إدارة النظام.
        </p>
        <div className="pt-2">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-orange text-white text-xs font-bold hover:bg-brand-orange-hover transition-all"
          >
            <span>العودة إلى لوحة التحكم</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="space-y-6 max-w-7xl mx-auto text-start">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-navy dark:text-white flex items-center gap-2.5">
            <Users className="h-6 w-6 text-brand-orange" />
            <span>إدارة أعضاء الفريق وتعيين الرتب</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            إدارة صلاحيات الأعضاء، ترقية الرتب المؤسسية، ومتابعة طلبات الانضمام للفريق
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-orange text-white text-xs sm:text-sm font-bold hover:bg-brand-orange-hover shadow-sm transition-all"
          >
            <UserPlus className="h-4 w-4" />
            <span>إضافة عضو جديد</span>
          </button>
        </div>
      </div>

      {/* Status Notifications */}
      {error && (
        <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-400 flex items-center gap-2.5">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-2.5">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {/* Tabs: Members vs Applications */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-4">
        <button
          type="button"
          onClick={() => setPageTab("members")}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
            pageTab === "members"
              ? "border-brand-orange text-brand-orange"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          }`}
        >
          <Users className="h-4 w-4" />
          <span>قائمة الأعضاء والرتب ({roster.length})</span>
        </button>

        {team?.id && (
          <button
            type="button"
            onClick={() => setPageTab("applications")}
            className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
              pageTab === "applications"
                ? "border-brand-orange text-brand-orange"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>طلبات الانضمام والاستمارات</span>
          </button>
        )}
      </div>

      {pageTab === "applications" && team?.id ? (
        <ApplicationsManager teamId={team.id} teamSlug={team.slug} />
      ) : (
        <>
          {/* Search Bar */}
          <div className="relative max-w-md">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="البحث بالاسم، البريد الإلكتروني، أو القسم..."
              className="w-full ps-9 pe-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange text-slate-900 dark:text-white"
            />
          </div>

          {/* Members Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs sm:text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-bold">
                  <tr>
                    <th className="px-5 py-3.5 text-start">العضو</th>
                    <th className="px-5 py-3.5 text-start">القسم الداخلي</th>
                    <th className="px-5 py-3.5 text-start">المسمى المخصص</th>
                    <th className="px-5 py-3.5 text-start">الرتبة والصلاحية (Rank)</th>
                    <th className="px-5 py-3.5 text-start">الساعات المعتمدة</th>
                    <th className="px-5 py-3.5 text-end">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                        جاري تحميل بيانات الأعضاء...
                      </td>
                    </tr>
                  ) : filteredRoster.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                        لا يوجد أعضاء مطابقين للبحث.
                      </td>
                    </tr>
                  ) : (
                    filteredRoster.map((m) => {
                      const isEditing = editingMemberId === m.id;
                      const isSaving = savingId === m.id;
                      const isPromoting = promotingId === m.id;

                      return (
                        <tr
                          key={m.id}
                          className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          {/* Member Identity */}
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              {m.user?.avatarUrl ? (
                                <img
                                  src={m.user.avatarUrl}
                                  alt={m.user.name || "Member"}
                                  className="h-10 w-10 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-slate-700 shrink-0"
                                />
                              ) : (
                                <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 font-bold shrink-0">
                                  {(m.user?.name || "U").substring(0, 2).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0">
                                <span className="font-bold text-slate-900 dark:text-white block truncate">
                                  {m.user?.name || "عضو"}
                                </span>
                                <span className="text-[11px] text-slate-400 font-mono block truncate">
                                  {m.user?.email}
                                </span>

                                {/* Badges & Metrics */}
                                <div className="flex flex-wrap items-center gap-1 mt-1">
                                  {m.user?.currentStreak !== undefined && m.user.currentStreak >= 3 && (
                                    <span
                                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-orange-50 dark:bg-orange-950/30 text-orange-800 dark:text-orange-400 text-[10px] font-bold border border-orange-200 dark:border-orange-800"
                                      title={`سلسلة إنجاز: ${m.user.currentStreak} مهام متتالية`}
                                    >
                                      <Flame className="h-3 w-3 text-orange-600" />
                                      <span>سلسلة إنجاز ({m.user.currentStreak})</span>
                                    </span>
                                  )}
                                  {m.user?.memberOfMonthCount !== undefined && m.user.memberOfMonthCount > 0 && (
                                    <span
                                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-400 text-[10px] font-bold border border-emerald-200 dark:border-emerald-800"
                                      title={`متطوع الشهر ×${m.user.memberOfMonthCount}`}
                                    >
                                      <Trophy className="h-3 w-3 text-emerald-600" />
                                      <span>متطوع التميز ×{m.user.memberOfMonthCount}</span>
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Department */}
                          <td className="px-5 py-4">
                            {isEditing ? (
                              <select
                                value={editDeptId}
                                onChange={(e) => setEditDeptId(e.target.value)}
                                className="px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                              >
                                <option value="">بدون قسم</option>
                                {departments.map((d) => (
                                  <option key={d.id} value={d.id}>
                                    {d.name}
                                  </option>
                                ))}
                              </select>
                            ) : m.department ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs border border-slate-200 dark:border-slate-700">
                                <Layers className="h-3.5 w-3.5 text-brand-orange" />
                                <span>{m.department.name}</span>
                              </span>
                            ) : (
                              <span className="text-slate-400 text-xs italic">غير محدد</span>
                            )}
                          </td>

                          {/* Custom Title */}
                          <td className="px-5 py-4">
                            {isEditing ? (
                              <input
                                type="text"
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                placeholder="مثال: منسق ميداني"
                                className="px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-white w-36"
                              />
                            ) : m.customTitle ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800 text-orange-800 dark:text-orange-400 font-bold text-xs">
                                <Award className="h-3.5 w-3.5 text-brand-orange" />
                                <span>{m.customTitle}</span>
                              </span>
                            ) : (
                              <span className="text-slate-400 text-xs italic">لا يوجد</span>
                            )}
                          </td>

                          {/* Role & Rank Dropdown (Admin Promotion) */}
                          <td className="px-5 py-4">
                            {isEditing ? (
                              <div className="space-y-1.5">
                                <select
                                  value={editRole}
                                  onChange={(e) => setEditRole(e.target.value as TeamRole)}
                                  className="px-2.5 py-1 border border-slate-200 dark:border-slate-700 rounded-lg text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-white block w-full font-bold"
                                >
                                  <option value={TeamRole.VOLUNTEER}>عضو متطوع (MEMBER / VOLUNTEER)</option>
                                  <option value={TeamRole.TEAM_ADMIN}>مدير فريق (TEAM_ADMIN)</option>
                                </select>

                                <select
                                  value={editAcademicRole}
                                  onChange={(e) => setEditAcademicRole(e.target.value)}
                                  className="px-2.5 py-1 border border-purple-200 dark:border-purple-800 rounded-lg text-xs bg-purple-50/50 dark:bg-purple-950/30 text-purple-900 dark:text-purple-300 block w-full font-bold"
                                >
                                  <option value="MEMBER">عضو اعتيادي (MEMBER)</option>
                                  <option value="ADVISOR">مستشار أكاديمي (ADVISOR)</option>
                                  <option value="LEAD">قائد مشروع (LEAD)</option>
                                </select>
                              </div>
                            ) : (
                              <div className="flex flex-col gap-1.5 items-start">
                                {/* Quick Rank Promotion Dropdown */}
                                <div className="flex items-center gap-2">
                                  <select
                                    disabled={isPromoting}
                                    value={m.role}
                                    onChange={(e) =>
                                      handlePromoteRole(m.id, e.target.value as TeamRole, m.academicRole)
                                    }
                                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                                      m.role === TeamRole.TEAM_ADMIN
                                        ? "bg-orange-50 dark:bg-orange-950/40 text-brand-orange border-orange-300 dark:border-orange-800"
                                        : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                                    }`}
                                  >
                                    <option value={TeamRole.VOLUNTEER}>عضو متطوع (MEMBER)</option>
                                    <option value={TeamRole.TEAM_ADMIN}>مدير فريق (TEAM_ADMIN)</option>
                                  </select>
                                </div>

                                {m.academicRole === "ADVISOR" && (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950/50 text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-800">
                                    <GraduationCap className="h-3 w-3 text-purple-600" />
                                    <span>مستشار أكاديمي (ADVISOR)</span>
                                  </span>
                                )}
                              </div>
                            )}
                          </td>

                          {/* Hours */}
                          <td className="px-5 py-4 font-mono font-bold text-slate-700 dark:text-slate-300">
                            {m.user?.totalVerifiedHours ?? 0} {terms.hoursUnit}
                          </td>

                          {/* Actions */}
                          <td className="px-5 py-4 text-end">
                            {isEditing ? (
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleSaveMember(m.id)}
                                  disabled={isSaving}
                                  className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
                                  title="حفظ التعديلات"
                                >
                                  <Check className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={cancelEditing}
                                  className="p-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-300 transition-colors"
                                  title="إلغاء"
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => startEditing(m)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-brand-orange hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                  title="تعديل المسمى والقسم"
                                >
                                  <Edit2 className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemove(m.id)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                                  title="إزالة العضو"
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ADD MEMBER MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5" dir="rtl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-brand-orange" />
                <span>إضافة عضو جديد للفريق</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddMember} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  البريد الإلكتروني للعضو المسجل *
                </label>
                <input
                  type="email"
                  required
                  value={addEmail}
                  onChange={(e) => setAddEmail(e.target.value)}
                  placeholder="member@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  الرتبة والصلاحية (Role)
                </label>
                <select
                  value={addRole}
                  onChange={(e) => setAddRole(e.target.value as TeamRole)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange text-slate-900 dark:text-white"
                >
                  <option value={TeamRole.VOLUNTEER}>عضو متطوع (MEMBER / VOLUNTEER)</option>
                  <option value={TeamRole.TEAM_ADMIN}>مدير فريق (TEAM_ADMIN)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  المسمى المخصص داخل الفريق
                </label>
                <input
                  type="text"
                  value={addTitle}
                  onChange={(e) => setAddTitle(e.target.value)}
                  placeholder="مثال: مسؤول العلاقات العامة"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  القسم الداخلي
                </label>
                <select
                  value={addDeptId}
                  onChange={(e) => setAddDeptId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange text-slate-900 dark:text-white"
                >
                  <option value="">بدون قسم</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={addLoading}
                  className="px-5 py-2.5 rounded-xl bg-brand-orange text-white text-xs font-bold hover:bg-brand-orange-hover shadow-sm disabled:opacity-50"
                >
                  {addLoading ? "جاري الإضافة..." : "إضافة العضو"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
