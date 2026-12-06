"use client";

import React, { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import {
  Briefcase,
  Plus,
  Trash2,
  Edit,
  ExternalLink,
  Building2,
  AlertCircle,
  CheckCircle2,
  X,
  Loader2,
  Layers,
  ArrowRight,
} from "lucide-react";
import {
  getAdminTeamsForUser,
  getTeamProjects,
  createTeamProject,
  updateTeamProject,
  deleteTeamProject,
  TeamProjectItem,
} from "@/lib/actions/projects";

interface TeamOption {
  id: string;
  name: string;
  slug: string;
}

export default function DashboardProjectsPage() {
  const { data: session, status } = useSession();
  const [teams, setTeams] = useState<TeamOption[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<string>("");
  const [projects, setProjects] = useState<TeamProjectItem[]>([]);
  const [loadingTeams, setLoadingTeams] = useState(true);
  const [loadingProjects, setLoadingProjects] = useState(false);

  // Notifications
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<TeamProjectItem | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formLinks, setFormLinks] = useState<string[]>([""]);
  const [saving, setSaving] = useState(false);

  // Delete state
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Load teams
  useEffect(() => {
    async function loadTeams() {
      if (status === "loading") return;
      setLoadingTeams(true);
      setError(null);

      const res = await getAdminTeamsForUser();
      if (res.success && res.data && res.data.length > 0) {
        setTeams(res.data);
        // Default to activeTeamId from session if matched, otherwise first team
        const sessionActiveTeam = res.data.find(
          (t) => t.id === session?.user?.activeTeamId
        );
        setSelectedTeamId(sessionActiveTeam ? sessionActiveTeam.id : res.data[0].id);
      } else {
        setTeams([]);
        if (res.error) setError(res.error);
      }
      setLoadingTeams(false);
    }

    loadTeams();
  }, [session, status]);

  // Load projects whenever selected team changes
  useEffect(() => {
    async function loadProjects() {
      if (!selectedTeamId) {
        setProjects([]);
        return;
      }

      setLoadingProjects(true);
      setError(null);
      const res = await getTeamProjects(selectedTeamId);
      if (res.success && res.data) {
        setProjects(res.data);
      } else {
        setProjects([]);
        if (res.error) setError(res.error);
      }
      setLoadingProjects(false);
    }

    loadProjects();
  }, [selectedTeamId]);

  // Open Create Modal
  const openCreateModal = () => {
    setEditingProject(null);
    setFormTitle("");
    setFormDescription("");
    setFormLinks([""]);
    setError(null);
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const openEditModal = (project: TeamProjectItem) => {
    setEditingProject(project);
    setFormTitle(project.title);
    setFormDescription(project.description);
    setFormLinks(project.links && project.links.length > 0 ? [...project.links] : [""]);
    setError(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingProject(null);
    setFormTitle("");
    setFormDescription("");
    setFormLinks([""]);
    setSaving(false);
  };

  // Dynamic link handlers
  const handleAddLink = () => {
    setFormLinks((prev) => [...prev, ""]);
  };

  const handleUpdateLink = (index: number, val: string) => {
    setFormLinks((prev) => {
      const copy = [...prev];
      copy[index] = val;
      return copy;
    });
  };

  const handleRemoveLink = (index: number) => {
    setFormLinks((prev) => {
      const filtered = prev.filter((_, i) => i !== index);
      return filtered.length > 0 ? filtered : [""];
    });
  };

  // Save Project (Create or Update)
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeamId) {
      setError("يرجى اختيار الفريق أولاً.");
      return;
    }

    if (!formTitle.trim()) {
      setError("يرجى إدخال عنوان المشروع.");
      return;
    }

    if (!formDescription.trim()) {
      setError("يرجى إدخال وصف تفصيلي للمشروع.");
      return;
    }

    setSaving(true);
    setError(null);

    const validLinks = formLinks
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (editingProject) {
      // Update
      const res = await updateTeamProject({
        id: editingProject.id,
        teamId: selectedTeamId,
        title: formTitle.trim(),
        description: formDescription.trim(),
        links: validLinks,
      });

      if (res.success && res.data) {
        setSuccess("تم تحديث بيانات المشروع بنجاح.");
        closeModal();
        // Refresh list
        const refresh = await getTeamProjects(selectedTeamId);
        if (refresh.success && refresh.data) setProjects(refresh.data);
      } else {
        setError(res.error || "فشل تحديث المشروع.");
      }
    } else {
      // Create
      const res = await createTeamProject({
        teamId: selectedTeamId,
        title: formTitle.trim(),
        description: formDescription.trim(),
        links: validLinks,
      });

      if (res.success && res.data) {
        setSuccess("تم إضافة المشروع الجديد بنجاح إلى ملف إنجازات الفريق.");
        closeModal();
        // Refresh list
        const refresh = await getTeamProjects(selectedTeamId);
        if (refresh.success && refresh.data) setProjects(refresh.data);
      } else {
        setError(res.error || "فشل إضافة المشروع.");
      }
    }
    setSaving(false);
  };

  // Delete Project
  const handleDelete = async (id: string) => {
    if (!window.confirm("هل أنت متأكد من رغبتك في حذف هذا المشروع نهائياً؟")) {
      return;
    }

    setDeletingId(id);
    setError(null);

    const res = await deleteTeamProject(id, selectedTeamId);
    if (res.success) {
      setSuccess("تم حذف المشروع بنجاح.");
      setProjects((prev) => prev.filter((p) => p.id !== id));
    } else {
      setError(res.error || "فشل حذف المشروع.");
    }
    setDeletingId(null);
  };

  const currentTeam = teams.find((t) => t.id === selectedTeamId);

  return (
    <div dir="rtl" className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6 lg:p-8 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
            <Briefcase className="h-3.5 w-3.5" />
            <span>ملف الأعمال والمشاريع</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            مشاريع وإنجازات الفريق
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            إدارة وتوثيق الإنجازات والمشاريع السابقة التي تظهر في الصفحة العامة للفريق
          </p>
        </div>

        {/* Team Selector & Action */}
        <div className="flex flex-wrap items-center gap-3">
          {teams.length > 1 && (
            <div className="relative">
              <select
                value={selectedTeamId}
                onChange={(e) => setSelectedTeamId(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm rounded-xl px-4 py-2.5 outline-none focus:border-brand-orange transition-colors cursor-pointer"
              >
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {currentTeam && (
            <Link
              href={`/teams/${currentTeam.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 text-xs font-medium transition-all"
            >
              <span>معاينة الصفحة العامة</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}

          <button
            onClick={openCreateModal}
            disabled={!selectedTeamId}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange/90 text-white font-bold text-xs sm:text-sm shadow-md transition-all active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="h-4 w-4" />
            <span>إضافة مشروع جديد</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div className="p-4 rounded-2xl bg-red-950/50 border border-red-900 text-red-300 text-xs sm:text-sm flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={() => setError(null)}
            className="text-red-400 hover:text-red-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-2xl bg-emerald-950/50 border border-emerald-900 text-emerald-300 text-xs sm:text-sm flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>{success}</span>
          </div>
          <button
            onClick={() => setSuccess(null)}
            className="text-emerald-400 hover:text-emerald-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Loading state for teams */}
      {loadingTeams && (
        <div className="flex items-center justify-center py-16 text-slate-400 gap-2">
          <Loader2 className="h-5 w-5 animate-spin text-brand-orange" />
          <span className="text-sm">جاري التحقق من صلاحيات إدارة الفريق...</span>
        </div>
      )}

      {/* No Teams Administered State */}
      {!loadingTeams && teams.length === 0 && (
        <div className="p-12 text-center bg-slate-900/60 rounded-3xl border border-slate-800 space-y-3">
          <Building2 className="h-10 w-10 text-slate-600 mx-auto" />
          <h2 className="text-lg font-bold text-white">لا توجد فرق مصرح لك بإدارتها</h2>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            خاصية إدارة المشاريع والإنجازات متاحة فقط لمديري الفرق المعتمدين والمشرفين الإداريين.
          </p>
        </div>
      )}

      {/* Projects List */}
      {!loadingTeams && teams.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <span>المشاريع الموثقة لفريق ({currentTeam?.name})</span>
            <span className="font-mono bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800">
              {projects.length} مشاريع
            </span>
          </div>

          {loadingProjects ? (
            <div className="flex items-center justify-center py-16 text-slate-400 gap-2">
              <Loader2 className="h-5 w-5 animate-spin text-brand-orange" />
              <span className="text-sm">جاري تحميل سجل المشاريع...</span>
            </div>
          ) : projects.length === 0 ? (
            <div className="p-12 text-center bg-slate-900/40 rounded-3xl border border-dashed border-slate-800 space-y-4">
              <Briefcase className="h-10 w-10 text-slate-600 mx-auto" />
              <div className="space-y-1">
                <h3 className="text-base font-bold text-white">
                  لم يتم إضافة أي مشاريع أو إنجازات سابقة
                </h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  قم بإضافة المشروعات والمخرجات التي نفذها الفريق لتعزيز ملف الفريق العام وجذب المتطوعين والشركاء.
                </p>
              </div>
              <button
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-brand-orange text-xs font-bold transition-all"
              >
                <Plus className="h-4 w-4" />
                <span>إضافة أول مشروع</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {projects.map((proj) => (
                <div
                  key={proj.id}
                  className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between space-y-4 shadow-sm"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-base font-bold text-white leading-snug">
                        {proj.title}
                      </h3>
                      <span className="text-[11px] text-slate-400 font-mono shrink-0 bg-slate-800/80 px-2.5 py-0.5 rounded-md border border-slate-700/60">
                        {new Date(proj.createdAt).toLocaleDateString("ar-EG", {
                          year: "numeric",
                          month: "short",
                        })}
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                      {proj.description}
                    </p>

                    {proj.links && proj.links.length > 0 && (
                      <div className="pt-2 border-t border-slate-800/80 space-y-2">
                        <span className="text-[11px] font-semibold text-slate-400 block">
                          روابط وتوثيق المشروع ({proj.links.length}):
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {proj.links.map((link, idx) => {
                            let displayLabel = link;
                            try {
                              displayLabel = new URL(link).hostname.replace(/^www\./, "");
                            } catch {}
                            return (
                              <a
                                key={idx}
                                href={link.startsWith("http") ? link : `https://${link}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-brand-orange text-xs font-medium border border-slate-700 transition-colors"
                              >
                                <ExternalLink className="h-3 w-3 shrink-0" />
                                <span className="truncate max-w-[180px]">
                                  {displayLabel || "رابط التوثيق"}
                                </span>
                              </a>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-2">
                    <button
                      onClick={() => openEditModal(proj)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-all"
                    >
                      <Edit className="h-3.5 w-3.5 text-slate-400" />
                      <span>تعديل</span>
                    </button>
                    <button
                      onClick={() => handleDelete(proj.id)}
                      disabled={deletingId === proj.id}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-950/40 hover:bg-red-900/60 text-red-400 text-xs font-medium border border-red-900/40 transition-all disabled:opacity-50"
                    >
                      {deletingId === proj.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                      <span>حذف</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Project Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="space-y-0.5">
                <h2 className="text-lg font-bold text-white">
                  {editingProject ? "تعديل بيانات المشروع" : "إضافة مشروع جديد للملف التعريفي"}
                </h2>
                <p className="text-xs text-slate-400">
                  {currentTeam?.name}
                </p>
              </div>
              <button
                onClick={closeModal}
                className="p-1 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5">
              {/* Title */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  عنوان المشروع أو الإنجاز <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="مثال: حملة الإغاثة الشتوية المتكاملة 2025"
                  required
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs sm:text-sm outline-none focus:border-brand-orange transition-colors"
                />
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  وصف المشروع والمخرجات الميدانية/التقنية <span className="text-red-400">*</span>
                </label>
                <textarea
                  rows={4}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="اكتب نبذة وافية عن أهداف المشروع، عدد المستفيدين، وأبرز النتائج المنجزة..."
                  required
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs sm:text-sm outline-none focus:border-brand-orange transition-colors resize-none leading-relaxed"
                />
              </div>

              {/* Multiple Links */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-300">
                    روابط وتوثيق المشروع (تقارير، منشورات، مواقع)
                  </label>
                  <button
                    type="button"
                    onClick={handleAddLink}
                    className="inline-flex items-center gap-1 text-xs text-brand-orange hover:underline font-semibold"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>إضافة رابط آخر</span>
                  </button>
                </div>

                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {formLinks.map((link, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="url"
                        value={link}
                        onChange={(e) => handleUpdateLink(idx, e.target.value)}
                        placeholder="https://example.com/project-report"
                        className="flex-1 px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs outline-none focus:border-brand-orange transition-colors"
                      />
                      {formLinks.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveLink(idx)}
                          className="p-2 rounded-xl text-red-400 hover:text-red-300 hover:bg-red-950/50 transition-colors"
                          title="حذف الرابط"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Form Actions */}
              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs sm:text-sm font-semibold transition-all"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange/90 text-white text-xs sm:text-sm font-bold shadow-md transition-all active:scale-[0.99] disabled:opacity-50"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{editingProject ? "حفظ التعديلات" : "إضافة المشروع"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
