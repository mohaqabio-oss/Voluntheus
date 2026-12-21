"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Building2,
  CheckCircle2,
  AlertCircle,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Trash2,
  Upload,
  ExternalLink,
  X,
} from "lucide-react";
import {
  getAllPlatformPartners,
  createPlatformPartner,
  updatePlatformPartner,
  togglePlatformPartnerVisibility,
  reorderPlatformPartners,
  deletePlatformPartner,
} from "@/lib/actions/partners";
import {
  PARTNER_CATEGORY_LABELS_AR,
  PARTNER_CATEGORY_STYLES,
  type PartnerCategoryKey,
  type PlatformPartnerItem,
} from "@/lib/site-content-types";
import { uploadMediaFile } from "@/lib/upload-client";

const CATEGORY_OPTIONS: PartnerCategoryKey[] = [
  "SPONSOR",
  "SUPPORTER",
  "PARTNER",
  "COLLABORATION",
];

export function PartnersAdminPanel() {
  const [partners, setPartners] = useState<PlatformPartnerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<PartnerCategoryKey>("PARTNER");
  const [logoUrl, setLogoUrl] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [description, setDescription] = useState("");
  const [isVisible, setIsVisible] = useState(true);

  const showToast = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3500);
  };

  const loadPartners = async () => {
    setLoading(true);
    try {
      const res = await getAllPlatformPartners();
      if (res.success) {
        setPartners(res.data);
      } else {
        setError(res.error || "تعذر تحميل قائمة الشركاء والرعاة.");
      }
    } catch {
      setError("حدث خطأ أثناء تحميل قائمة الشركاء.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPartners();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setCategory("PARTNER");
    setLogoUrl("");
    setWebsiteUrl("");
    setDescription("");
    setIsVisible(true);
  };

  const startEdit = (item: PlatformPartnerItem) => {
    setEditingId(item.id);
    setName(item.name);
    setCategory(item.category);
    setLogoUrl(item.logoUrl || "");
    setWebsiteUrl(item.websiteUrl || "");
    setDescription(item.description || "");
    setIsVisible(item.isVisible);
    setError(null);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    setError(null);
    try {
      const url = await uploadMediaFile(file, "partners");
      setLogoUrl(url);
      showToast("تم رفع شعار الجهة بنجاح.");
    } catch (err: any) {
      setError(err?.message || "تعذر رفع الشعار.");
    } finally {
      setUploadingLogo(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("يرجى إدخال اسم الشريك أو الراعي.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: name.trim(),
        category,
        logoUrl: logoUrl.trim() || null,
        websiteUrl: websiteUrl.trim() || null,
        description: description.trim() || null,
        isVisible,
      };

      const res = editingId
        ? await updatePlatformPartner(editingId, payload)
        : await createPlatformPartner(payload);

      if (res.success) {
        showToast(
          editingId
            ? "تم تحديث بيانات الشريك بنجاح."
            : "تمت إضافة الشريك أو الراعي بنجاح."
        );
        resetForm();
        await loadPartners();
      } else {
        setError(res.error || "تعذر حفظ بيانات الشريك.");
      }
    } catch {
      setError("حدث خطأ أثناء الاتصال بالخادم.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisibility = async (item: PlatformPartnerItem) => {
    setBusyId(item.id);
    setError(null);
    try {
      const res = await togglePlatformPartnerVisibility(item.id, !item.isVisible);
      if (res.success) {
        setPartners((prev) =>
          prev.map((p) =>
            p.id === item.id ? { ...p, isVisible: !item.isVisible } : p
          )
        );
        showToast(
          !item.isVisible ? "تم إظهار الشريك في الصفحات العامة." : "تم إخفاء الشريك مؤقتاً."
        );
      } else {
        setError(res.error || "تعذر تحديث حالة الظهور.");
      }
    } catch {
      setError("تعذر الاتصال بالخادم.");
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= partners.length) return;
    const next = [...partners];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    setPartners(next);
    setBusyId(moved.id);
    try {
      const res = await reorderPlatformPartners(next.map((p) => p.id));
      if (!res.success) {
        setError(res.error || "تعذر حفظ الترتيب الجديد.");
        await loadPartners();
      } else {
        showToast("تم تحديث ترتيب العرض.");
      }
    } catch {
      setError("تعذر حفظ الترتيب.");
      await loadPartners();
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      const res = await deletePlatformPartner(id);
      if (res.success) {
        setPartners((prev) => prev.filter((p) => p.id !== id));
        setConfirmDeleteId(null);
        if (editingId === id) resetForm();
        showToast("تم حذف الشريك بنجاح.");
      } else {
        setError(res.error || "تعذر حذف الشريك.");
      }
    } catch {
      setError("تعذر الاتصال بالخادم.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div dir="rtl" className="space-y-6">
      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-rose-500 hover:text-rose-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Add / Edit Partner Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-5"
      >
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">
              {editingId ? "تعديل بيانات الشريك أو الراعي" : "إضافة شريك أو راعٍ جديد"}
            </h2>
            <p className="text-xs text-[#475569] mt-0.5">
              تظهر الجهات المفعّلة تلقائياً في الصفحة الرئيسية وصفحة «عن المنصة»، ويختفي القسم تماماً عند عدم وجود عناصر ظاهرة.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-[#475569] hover:text-[#0F172A] px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]"
            >
              إلغاء التعديل
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1.5">
              اسم الجهة / الراعي *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: وزارة الشباب والرياضة"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1.5">
              التصنيف
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as PartnerCategoryKey)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            >
              {CATEGORY_OPTIONS.map((key) => (
                <option key={key} value={key}>
                  {PARTNER_CATEGORY_LABELS_AR[key]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1.5">
              رابط الموقع الإلكتروني (اختياري)
            </label>
            <input
              type="url"
              dir="ltr"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://example.org"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1.5">
              الشعار (رفع صورة أو إدخال رابط)
            </label>
            <div className="flex items-center gap-2">
              <div className="h-10 w-10 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-center overflow-hidden shrink-0">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt="معاينة الشعار"
                    className="h-full w-full object-contain p-1"
                  />
                ) : (
                  <Building2 className="h-4 w-4 text-[#94A3B8]" />
                )}
              </div>
              <input
                type="text"
                dir="ltr"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://... أو ارفع صورة"
                className="flex-1 min-w-0 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#CCFBF1] bg-[#F0FDFA] text-[#0D9488] text-xs font-bold hover:bg-teal-100/70 transition-colors cursor-pointer shrink-0">
                {uploadingLogo ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <span>رفع</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleLogoUpload}
                  className="hidden"
                  disabled={uploadingLogo}
                />
              </label>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#334155] mb-1.5">
            وصف مختصر (اختياري)
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={300}
            placeholder="نبذة سريعة عن نوع الدعم أو الشراكة..."
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#E2E8F0]">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#334155] cursor-pointer">
            <input
              type="checkbox"
              checked={isVisible}
              onChange={(e) => setIsVisible(e.target.checked)}
              className="h-4 w-4 rounded border-[#CBD5E1] text-[#0D9488] focus:ring-[#0D9488]"
            />
            <span>إظهار هذه الجهة في الصفحة الرئيسية وصفحة عن المنصة</span>
          </label>

          <button
            type="submit"
            disabled={saving || uploadingLogo}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0D9488] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0F766E] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            <span>
              {saving
                ? "جاري الحفظ..."
                : editingId
                ? "حفظ التعديلات"
                : "إضافة إلى القائمة"}
            </span>
          </button>
        </div>
      </form>

      {/* Partners List */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">
              قائمة الشركاء والرعاة ({partners.length})
            </h2>
            <p className="text-xs text-[#475569]">
              استخدم أسهم التحريك لإعادة ترتيب ظهور البطاقات في الموقع العام.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="py-10 text-center text-xs text-[#475569] animate-pulse">
            جاري تحميل قائمة الشركاء والرعاة...
          </div>
        ) : partners.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#64748B] border border-dashed border-[#CBD5E1] rounded-2xl bg-[#F8FAFC]">
            لا توجد جهات راعية أو شريكة مضافة حالياً. يختفي قسم الشركاء تلقائياً من الموقع العام حتى تضيف أول جهة.
          </div>
        ) : (
          <div className="space-y-3">
            {partners.map((item, idx) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="h-12 w-12 rounded-xl border border-[#E2E8F0] bg-white flex items-center justify-center overflow-hidden shrink-0 p-1">
                    {item.logoUrl ? (
                      <img
                        src={item.logoUrl}
                        alt={item.name}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <Building2 className="h-5 w-5 text-[#0D9488]" />
                    )}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-[#0F172A] truncate">
                        {item.name}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          PARTNER_CATEGORY_STYLES[item.category]
                        }`}
                      >
                        {PARTNER_CATEGORY_LABELS_AR[item.category]}
                      </span>
                      {!item.isVisible && (
                        <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-[#475569]">
                          مخفي
                        </span>
                      )}
                    </div>
                    {item.description && (
                      <p className="text-xs text-[#475569] truncate max-w-md">
                        {item.description}
                      </p>
                    )}
                    {item.websiteUrl && (
                      <a
                        href={item.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        dir="ltr"
                        className="inline-flex items-center gap-1 text-[11px] text-[#0D9488] hover:underline"
                      >
                        <ExternalLink className="h-3 w-3" />
                        <span className="truncate max-w-[220px]">
                          {item.websiteUrl}
                        </span>
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 justify-end">
                  <button
                    type="button"
                    disabled={idx === 0 || busyId === item.id}
                    onClick={() => handleMove(idx, -1)}
                    title="تحريك للأعلى"
                    className="p-2 rounded-lg border border-[#E2E8F0] bg-white text-[#475569] hover:text-[#0F172A] disabled:opacity-40"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === partners.length - 1 || busyId === item.id}
                    onClick={() => handleMove(idx, 1)}
                    title="تحريك للأسفل"
                    className="p-2 rounded-lg border border-[#E2E8F0] bg-white text-[#475569] hover:text-[#0F172A] disabled:opacity-40"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => handleToggleVisibility(item)}
                    title={item.isVisible ? "إخفاء" : "إظهار"}
                    className="p-2 rounded-lg border border-[#E2E8F0] bg-white text-[#475569] hover:text-[#0D9488] disabled:opacity-40"
                  >
                    {item.isVisible ? (
                      <Eye className="h-3.5 w-3.5" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    title="تعديل"
                    className="p-2 rounded-lg border border-[#E2E8F0] bg-white text-[#475569] hover:text-[#0D9488]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>

                  {confirmDeleteId === item.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleDelete(item.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold hover:bg-rose-700 disabled:opacity-50"
                      >
                        تأكيد الحذف
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[#475569] text-[11px] font-semibold"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      title="حذف"
                      className="p-2 rounded-lg border border-[#E2E8F0] bg-white text-slate-400 hover:text-rose-600 hover:border-rose-200"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
