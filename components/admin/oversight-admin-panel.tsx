"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Landmark,
  Loader2,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
} from "lucide-react";
import {
  assignOversightSupervisor,
  createOversightEntity,
  deleteOversightEntity,
  getOversightAdminOverview,
  removeOversightSupervisor,
  updateTeamOversightLink,
  type OversightAdminEntityRow,
  type OversightAdminTeamRow,
} from "@/lib/actions/oversight";
import { uploadMediaFile } from "@/lib/upload-client";

interface TeamDraft {
  oversightEntityId: string;
  isOfficiallyVerified: boolean;
  governorate: string;
  officialRegNumber: string;
}

export function OversightAdminPanel() {
  const [loading, setLoading] = useState(true);
  const [entities, setEntities] = useState<OversightAdminEntityRow[]>([]);
  const [teams, setTeams] = useState<OversightAdminTeamRow[]>([]);
  const [teamDrafts, setTeamDrafts] = useState<Record<string, TeamDraft>>({});

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Create Entity Form
  const [entityName, setEntityName] = useState("");
  const [entitySlug, setEntitySlug] = useState("");
  const [entityLogoUrl, setEntityLogoUrl] = useState("");
  const [entityDescription, setEntityDescription] = useState("");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [creatingEntity, setCreatingEntity] = useState(false);

  // Assign Supervisor Form
  const [supEntityId, setSupEntityId] = useState("");
  const [supEmail, setSupEmail] = useState("");
  const [supJobTitle, setSupJobTitle] = useState("");
  const [assigningSup, setAssigningSup] = useState(false);

  // Team filtering & saving
  const [teamQuery, setTeamQuery] = useState("");
  const [savingTeamId, setSavingTeamId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await getOversightAdminOverview();
    if (!res.success) {
      setError(res.error || "تعذر تحميل بيانات الجهات الرقابية.");
    } else {
      setEntities(res.entities);
      setTeams(res.teams);
      if (res.entities.length > 0 && !supEntityId) {
        setSupEntityId(res.entities[0].id);
      }
      const nextDrafts: Record<string, TeamDraft> = {};
      for (const t of res.teams) {
        nextDrafts[t.id] = {
          oversightEntityId: t.oversightEntityId || "",
          isOfficiallyVerified: t.isOfficiallyVerified,
          governorate: t.governorate || "",
          officialRegNumber: t.officialRegNumber || "",
        };
      }
      setTeamDrafts(nextDrafts);
    }
    setLoading(false);
  }, [supEntityId]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const showSuccess = (msg: string) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(null), 4000);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    setError(null);
    try {
      const url = await uploadMediaFile(file, "logos");
      setEntityLogoUrl(url);
    } catch (err: any) {
      setError(err?.message || "تعذر رفع شعار الجهة.");
    } finally {
      setUploadingLogo(false);
      e.target.value = "";
    }
  };

  const handleCreateEntity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!entityName.trim()) return;
    setCreatingEntity(true);
    setError(null);
    const res = await createOversightEntity({
      name: entityName.trim(),
      slug: entitySlug.trim() || undefined,
      logoUrl: entityLogoUrl || null,
      description: entityDescription.trim() || null,
    });
    setCreatingEntity(false);
    if (!res.success) {
      setError(res.error || "تعذر إنشاء الجهة.");
      return;
    }
    setEntityName("");
    setEntitySlug("");
    setEntityLogoUrl("");
    setEntityDescription("");
    showSuccess("تم إنشاء الجهة الرقابية بنجاح.");
    await loadOverview();
  };

  const handleDeleteEntity = async (entityId: string) => {
    setBusyId(entityId);
    setError(null);
    const res = await deleteOversightEntity(entityId);
    setBusyId(null);
    if (!res.success) {
      setError(res.error || "تعذر حذف الجهة.");
      return;
    }
    showSuccess("تم حذف الجهة الرقابية.");
    await loadOverview();
  };

  const handleAssignSupervisor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supEntityId || !supEmail.trim()) return;
    setAssigningSup(true);
    setError(null);
    const res = await assignOversightSupervisor({
      entityId: supEntityId,
      email: supEmail.trim(),
      jobTitle: supJobTitle.trim() || null,
    });
    setAssigningSup(false);
    if (!res.success) {
      setError(res.error || "تعذر تعيين المشرف الرسمي.");
      return;
    }
    setSupEmail("");
    setSupJobTitle("");
    showSuccess("تم تعيين المشرف الرسمي للجهة بنجاح (صلاحية قراءة فقط).");
    await loadOverview();
  };

  const handleRemoveSupervisor = async (supervisorId: string) => {
    setBusyId(supervisorId);
    setError(null);
    const res = await removeOversightSupervisor(supervisorId);
    setBusyId(null);
    if (!res.success) {
      setError(res.error || "تعذر إزالة المشرف.");
      return;
    }
    showSuccess("تمت إزالة المشرف الرسمي بنجاح.");
    await loadOverview();
  };

  const handleSaveTeamLink = async (teamId: string) => {
    const draft = teamDrafts[teamId];
    if (!draft) return;
    setSavingTeamId(teamId);
    setError(null);
    const res = await updateTeamOversightLink({
      teamId,
      oversightEntityId: draft.oversightEntityId || null,
      isOfficiallyVerified: draft.oversightEntityId
        ? draft.isOfficiallyVerified
        : false,
      governorate: draft.governorate.trim() || null,
      officialRegNumber: draft.officialRegNumber.trim() || null,
    });
    setSavingTeamId(null);
    if (!res.success) {
      setError(res.error || "تعذر حفظ ربط وتوثيق الفريق.");
      return;
    }
    showSuccess("تم تحديث حالة الربط والاعتماد الرسمي للفريق.");
    await loadOverview();
  };

  const filteredTeams = useMemo(() => {
    const q = teamQuery.trim().toLowerCase();
    if (!q) return teams;
    return teams.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q) ||
        (t.governorate || "").toLowerCase().includes(q)
    );
  }, [teams, teamQuery]);

  if (loading) {
    return (
      <div
        dir="rtl"
        className="bg-white rounded-2xl border border-[#E2E8F0] p-12 text-center text-xs font-semibold text-[#475569] flex items-center justify-center gap-2"
      >
        <Loader2 className="h-4 w-4 animate-spin text-[#0D9488]" />
        <span>جارٍ تحميل إعدادات الجهات الراعية والرقابة...</span>
      </div>
    );
  }

  return (
    <div dir="rtl" className="space-y-6">
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {/* 1. Create Oversight Entity */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 shadow-xs space-y-5">
        <div className="border-b border-[#E2E8F0] pb-3 flex items-center gap-2">
          <Landmark className="h-5 w-5 text-[#0D9488]" />
          <div>
            <h2 className="font-bold text-base text-[#0F172A]">
              الجهات الراعية والرقابية الرسمية
            </h2>
            <p className="text-xs text-[#475569]">
              أنشئ جهات إشراف رسمية (مثل دوائر الرعاية العلمية والوزارات)
              لربط الفرق بها ومنح مشرفيها بوابة رقابية للقراءة فقط.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateEntity} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                اسم الجهة الرسمية *
              </label>
              <input
                type="text"
                required
                value={entityName}
                onChange={(e) => setEntityName(e.target.value)}
                placeholder="مثال: دائرة الرعاية العلمية — وزارة الشباب والرياضة"
                className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                المعرّف الفريد (اختياري)
              </label>
              <input
                type="text"
                dir="ltr"
                value={entitySlug}
                onChange={(e) => setEntitySlug(e.target.value)}
                placeholder="scientific-care-directorate"
                className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                شعار الجهة (اختياري)
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  disabled={uploadingLogo}
                  onChange={handleLogoUpload}
                  className="text-xs text-[#475569] file:ms-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#0F172A] file:text-white cursor-pointer"
                />
                {uploadingLogo && (
                  <Loader2 className="h-4 w-4 animate-spin text-[#0D9488]" />
                )}
                {entityLogoUrl && (
                  <img
                    src={entityLogoUrl}
                    alt="شعار الجهة"
                    className="h-10 w-10 rounded-lg object-contain border border-[#E2E8F0] p-0.5 bg-white"
                  />
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                وصف موجز (اختياري)
              </label>
              <input
                type="text"
                value={entityDescription}
                onChange={(e) => setEntityDescription(e.target.value)}
                placeholder="مهام الجهة ونطاق الإشراف..."
                className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={creatingEntity || uploadingLogo}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] px-5 py-2 text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>{creatingEntity ? "جارٍ الإنشاء..." : "إنشاء الجهة الراعية"}</span>
            </button>
          </div>
        </form>

        {/* Entities List */}
        {entities.length > 0 && (
          <div className="pt-4 border-t border-[#E2E8F0] space-y-3">
            <h3 className="text-xs font-bold text-[#475569]">
              الجهات المسجلة ({entities.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {entities.map((entity) => (
                <div
                  key={entity.id}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {entity.logoUrl ? (
                        <img
                          src={entity.logoUrl}
                          alt={entity.name}
                          className="h-11 w-11 rounded-xl object-contain border border-[#E2E8F0] bg-white p-1 shrink-0"
                        />
                      ) : (
                        <div className="h-11 w-11 rounded-xl bg-[#0D9488] text-white flex items-center justify-center shrink-0">
                          <Landmark className="h-5 w-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-[#0F172A] truncate">
                          {entity.name}
                        </h4>
                        <p className="text-[11px] text-[#475569] tabular-nums">
                          {entity.teamsCount} فرق مرتبطة •{" "}
                          {entity.supervisors.length} مشرف رسمي
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={busyId === entity.id}
                      onClick={() => handleDeleteEntity(entity.id)}
                      className="p-2 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer shrink-0"
                      title="حذف الجهة"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {entity.supervisors.length > 0 && (
                    <div className="pt-2 border-t border-[#E2E8F0] space-y-1.5">
                      <span className="text-[10px] font-bold text-[#475569] block">
                        المشرفون المعينون:
                      </span>
                      {entity.supervisors.map((sup) => (
                        <div
                          key={sup.id}
                          className="flex items-center justify-between gap-2 rounded-lg bg-white border border-[#E2E8F0] px-2.5 py-1.5 text-[11px]"
                        >
                          <div className="min-w-0 truncate">
                            <span className="font-bold text-[#0F172A]">
                              {sup.userName || sup.userEmail}
                            </span>
                            {sup.jobTitle && (
                              <span className="text-[#0D9488] font-semibold">
                                {" "}
                                • {sup.jobTitle}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={busyId === sup.id}
                            onClick={() => handleRemoveSupervisor(sup.id)}
                            className="text-rose-600 hover:underline font-semibold shrink-0 cursor-pointer"
                          >
                            إزالة
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 2. Assign Supervisors */}
      {entities.length > 0 && (
        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 shadow-xs space-y-4">
          <div className="border-b border-[#E2E8F0] pb-3 flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-[#0D9488]" />
            <div>
              <h2 className="font-bold text-base text-[#0F172A]">
                تعيين مشرف رسمي (صلاحية قراءة ورقابة فقط)
              </h2>
              <p className="text-xs text-[#475569]">
                يُمنح الحساب المعين دور المشرف الرسمي للوصول إلى بوابة الرقابة
                وإصدار التقارير دون إمكانية تعديل مهام أو أعضاء الفرق.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleAssignSupervisor}
            className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                الجهة الرقابية *
              </label>
              <select
                required
                value={supEntityId}
                onChange={(e) => setSupEntityId(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs text-[#0F172A]"
              >
                {entities.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                البريد الإلكتروني للمشرف *
              </label>
              <input
                type="email"
                required
                dir="ltr"
                value={supEmail}
                onChange={(e) => setSupEmail(e.target.value)}
                placeholder="supervisor@ministry.gov"
                className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] px-3 py-2 text-xs text-[#0F172A]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                الصفة الوظيفية
              </label>
              <input
                type="text"
                value={supJobTitle}
                onChange={(e) => setSupJobTitle(e.target.value)}
                placeholder="مثال: مدير متابعة الفرق العلمية"
                className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] px-3 py-2 text-xs text-[#0F172A]"
              />
            </div>

            <button
              type="submit"
              disabled={assigningSup}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] px-4 py-2 text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
            >
              <UserPlus className="h-4 w-4" />
              <span>{assigningSup ? "جارٍ التعيين..." : "تعيين المشرف"}</span>
            </button>
          </form>
        </section>
      )}

      {/* 3. Link & Officially Verify Teams */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#0D9488]" />
            <div>
              <h2 className="font-bold text-base text-[#0F172A]">
                ربط وتوثيق الفرق لدى الجهات الراعية
              </h2>
              <p className="text-xs text-[#475569]">
                حدد الجهة الراعية والمحافظة ورقم التسجيل الرسمي وفعل شارة
                الاعتماد الرسمي على صفحة الفريق.
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute start-3 top-2.5 h-4 w-4 text-[#64748B]" />
            <input
              type="text"
              value={teamQuery}
              onChange={(e) => setTeamQuery(e.target.value)}
              placeholder="بحث باسم الفريق أو المحافظة..."
              className="w-full min-h-[38px] rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] ps-9 pe-3 py-1.5 text-xs text-[#0F172A]"
            />
          </div>
        </div>

        <div className="space-y-3">
          {filteredTeams.map((team) => {
            const draft = teamDrafts[team.id] || {
              oversightEntityId: team.oversightEntityId || "",
              isOfficiallyVerified: team.isOfficiallyVerified,
              governorate: team.governorate || "",
              officialRegNumber: team.officialRegNumber || "",
            };
            const isSaving = savingTeamId === team.id;

            return (
              <div
                key={team.id}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-[#0D9488]" />
                    <span className="text-sm font-bold text-[#0F172A]">
                      {team.name}
                    </span>
                    <span
                      dir="ltr"
                      className="text-[11px] text-[#64748B] font-mono"
                    >
                      /{team.slug}
                    </span>
                  </div>
                  {draft.oversightEntityId && draft.isOfficiallyVerified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-2.5 py-0.5 text-[11px] font-bold text-[#0D9488]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>شارة الاعتماد الرسمي مفعّلة</span>
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
                  <select
                    value={draft.oversightEntityId}
                    onChange={(e) =>
                      setTeamDrafts((prev) => ({
                        ...prev,
                        [team.id]: {
                          ...draft,
                          oversightEntityId: e.target.value,
                          isOfficiallyVerified: e.target.value
                            ? draft.isOfficiallyVerified
                            : false,
                        },
                      }))
                    }
                    className="min-h-[40px] rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs text-[#0F172A]"
                  >
                    <option value="">غير مرتبط بجهة راعية</option>
                    {entities.map((ent) => (
                      <option key={ent.id} value={ent.id}>
                        {ent.name}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={draft.governorate}
                    onChange={(e) =>
                      setTeamDrafts((prev) => ({
                        ...prev,
                        [team.id]: { ...draft, governorate: e.target.value },
                      }))
                    }
                    placeholder="المحافظة (مثال: بغداد / الرياض)"
                    className="min-h-[40px] rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs text-[#0F172A]"
                  />

                  <input
                    type="text"
                    dir="ltr"
                    value={draft.officialRegNumber}
                    onChange={(e) =>
                      setTeamDrafts((prev) => ({
                        ...prev,
                        [team.id]: {
                          ...draft,
                          officialRegNumber: e.target.value,
                        },
                      }))
                    }
                    placeholder="رقم التسجيل الرسمي"
                    className="min-h-[40px] rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs text-[#0F172A]"
                  />

                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F172A] cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!draft.oversightEntityId}
                        checked={
                          Boolean(draft.oversightEntityId) &&
                          draft.isOfficiallyVerified
                        }
                        onChange={(e) =>
                          setTeamDrafts((prev) => ({
                            ...prev,
                            [team.id]: {
                              ...draft,
                              isOfficiallyVerified: e.target.checked,
                            },
                          }))
                        }
                        className="h-4 w-4 rounded border-[#CBD5E1] text-[#0D9488]"
                      />
                      <span>اعتماد رسمي</span>
                    </label>

                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleSaveTeamLink(team.id)}
                      className="min-h-[40px] rounded-xl bg-[#0D9488] hover:bg-[#0F766E] px-3.5 py-1.5 text-xs font-bold text-white disabled:opacity-50 cursor-pointer shrink-0"
                    >
                      {isSaving ? "جارٍ الحفظ..." : "حفظ"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
