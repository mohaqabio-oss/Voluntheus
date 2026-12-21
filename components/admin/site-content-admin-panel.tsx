"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import {
  getAdminSiteContent,
  updateSiteContent,
} from "@/lib/actions/site-content";
import {
  DEFAULT_SITE_CONTENT,
  SOCIAL_PLATFORM_LABELS_AR,
  type FullSiteContent,
  type SiteFooterQuickLink,
  type SiteFooterSocialLink,
  type SitePillarItem,
} from "@/lib/site-content-types";

const SOCIAL_PLATFORMS = Object.keys(SOCIAL_PLATFORM_LABELS_AR);

export function SiteContentAdminPanel() {
  const [content, setContent] = useState<FullSiteContent>(DEFAULT_SITE_CONTENT);
  const [section, setSection] = useState<"FOOTER" | "ABOUT" | "LANDING">(
    "FOOTER"
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await getAdminSiteContent();
        if (!active) return;
        if (res.success && res.data) {
          setContent(res.data);
        } else if (res.error) {
          setError(res.error);
        }
      } catch {
        if (active) setError("تعذر تحميل محتوى الموقع.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await updateSiteContent(content);
      if (res.success && res.data) {
        setContent(res.data);
        setSuccess("تم حفظ وتحديث نصوص الموقع والتذييل فوراً.");
        setTimeout(() => setSuccess(null), 4000);
      } else {
        setError(res.error || "تعذر حفظ المحتوى. يرجى التحقق من الروابط والحقول.");
      }
    } catch {
      setError("حدث خطأ غير متوقع أثناء الحفظ.");
    } finally {
      setSaving(false);
    }
  };

  const updateFooterField = <K extends keyof FullSiteContent["footer"]>(
    key: K,
    value: FullSiteContent["footer"][K]
  ) => {
    setContent((prev) => ({
      ...prev,
      footer: { ...prev.footer, [key]: value },
    }));
  };

  const updateAboutField = <K extends keyof FullSiteContent["about"]>(
    key: K,
    value: FullSiteContent["about"][K]
  ) => {
    setContent((prev) => ({
      ...prev,
      about: { ...prev.about, [key]: value },
    }));
  };

  const updateLandingField = <K extends keyof FullSiteContent["landing"]>(
    key: K,
    value: FullSiteContent["landing"][K]
  ) => {
    setContent((prev) => ({
      ...prev,
      landing: { ...prev.landing, [key]: value },
    }));
  };

  const updateSocial = (
    idx: number,
    patch: Partial<SiteFooterSocialLink>
  ) => {
    const next = [...content.footer.socialLinks];
    next[idx] = { ...next[idx], ...patch };
    updateFooterField("socialLinks", next);
  };

  const updateQuickLink = (
    idx: number,
    patch: Partial<SiteFooterQuickLink>
  ) => {
    const next = [...content.footer.quickLinks];
    next[idx] = { ...next[idx], ...patch };
    updateFooterField("quickLinks", next);
  };

  const updateAboutPillar = (idx: number, patch: Partial<SitePillarItem>) => {
    const next = [...content.about.pillars];
    next[idx] = { ...next[idx], ...patch };
    updateAboutField("pillars", next);
  };

  const updateLandingPillar = (idx: number, patch: Partial<SitePillarItem>) => {
    const next = [...content.landing.pillars];
    next[idx] = { ...next[idx], ...patch };
    updateLandingField("pillars", next);
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-xs text-[#475569] animate-pulse">
        جاري تحميل محرر النصوص والتذييل...
      </div>
    );
  }

  return (
    <div dir="rtl" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-2xl border border-[#E2E8F0] p-4 shadow-xs">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "FOOTER" as const, label: "التذييل (الفوتر)" },
            { id: "ABOUT" as const, label: "صفحة عن المنصة" },
            { id: "LANDING" as const, label: "نصوص الصفحة الرئيسية" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                section === tab.id
                  ? "bg-[#0D9488] text-white"
                  : "bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0] hover:text-[#0F172A]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0F766E] transition-colors disabled:opacity-50 cursor-pointer shrink-0"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>{saving ? "جاري الحفظ..." : "حفظ محتوى الموقع"}</span>
        </button>
      </div>

      {success && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* FOOTER EDITOR */}
      {section === "FOOTER" && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                اسم المنصة في التذييل
              </label>
              <input
                type="text"
                value={content.footer.brandName}
                onChange={(e) => updateFooterField("brandName", e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                بريد التواصل الرسمي
              </label>
              <input
                type="email"
                dir="ltr"
                value={content.footer.contactEmail}
                onChange={(e) =>
                  updateFooterField("contactEmail", e.target.value)
                }
                placeholder="support@voluntheus.org"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1.5">
              الوصف التعريفي أسفل الشعار
            </label>
            <textarea
              rows={2}
              value={content.footer.tagline}
              onChange={(e) => updateFooterField("tagline", e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                سطر الجهة / العنوان الرسمي
              </label>
              <input
                type="text"
                value={content.footer.officialAddress}
                onChange={(e) =>
                  updateFooterField("officialAddress", e.target.value)
                }
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                نص حقوق النشر (استخدم {"{year}"} للسنة التلقائية)
              </label>
              <input
                type="text"
                value={content.footer.copyrightText}
                onChange={(e) =>
                  updateFooterField("copyrightText", e.target.value)
                }
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>
          </div>

          {/* Social Links */}
          <div className="space-y-3 pt-4 border-t border-[#E2E8F0]">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0F172A]">
                روابط التواصل الاجتماعي
              </h3>
              <button
                type="button"
                onClick={() =>
                  updateFooterField("socialLinks", [
                    ...content.footer.socialLinks,
                    { platform: "instagram", label: "@voluntheus", url: "https://instagram.com/" },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[#CCFBF1] bg-[#F0FDFA] px-3 py-1.5 text-xs font-bold text-[#0D9488]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>إضافة رابط</span>
              </button>
            </div>
            <div className="space-y-2">
              {content.footer.socialLinks.map((link, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-[140px_1fr_1.5fr_auto] gap-2 items-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                >
                  <select
                    value={link.platform}
                    onChange={(e) =>
                      updateSocial(idx, { platform: e.target.value })
                    }
                    className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs"
                  >
                    {SOCIAL_PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {SOCIAL_PLATFORM_LABELS_AR[p]}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={link.label}
                    onChange={(e) =>
                      updateSocial(idx, { label: e.target.value })
                    }
                    placeholder="النص المعروض"
                    className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs"
                  />
                  <input
                    type="url"
                    dir="ltr"
                    value={link.url}
                    onChange={(e) => updateSocial(idx, { url: e.target.value })}
                    placeholder="https://..."
                    className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateFooterField(
                        "socialLinks",
                        content.footer.socialLinks.filter((_, i) => i !== idx)
                      )
                    }
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    title="حذف"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3 pt-4 border-t border-[#E2E8F0]">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0F172A]">
                الروابط السريعة في التذييل
              </h3>
              <button
                type="button"
                onClick={() =>
                  updateFooterField("quickLinks", [
                    ...content.footer.quickLinks,
                    { label: "رابط جديد", href: "/" },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[#CCFBF1] bg-[#F0FDFA] px-3 py-1.5 text-xs font-bold text-[#0D9488]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>إضافة رابط</span>
              </button>
            </div>
            <div className="space-y-2">
              {content.footer.quickLinks.map((link, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_auto] gap-2 items-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                >
                  <input
                    type="text"
                    value={link.label}
                    onChange={(e) =>
                      updateQuickLink(idx, { label: e.target.value })
                    }
                    placeholder="عنوان الرابط"
                    className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={link.href}
                    onChange={(e) =>
                      updateQuickLink(idx, { href: e.target.value })
                    }
                    placeholder="/about أو https://..."
                    className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateFooterField(
                        "quickLinks",
                        content.footer.quickLinks.filter((_, i) => i !== idx)
                      )
                    }
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    title="حذف"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ABOUT PAGE EDITOR */}
      {section === "ABOUT" && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                العنوان الرئيسي لصفحة «عن المنصة»
              </label>
              <input
                type="text"
                value={content.about.heroTitle}
                onChange={(e) => updateAboutField("heroTitle", e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                الوصف الفرعي تحت العنوان
              </label>
              <textarea
                rows={2}
                value={content.about.heroSubtitle}
                onChange={(e) =>
                  updateAboutField("heroSubtitle", e.target.value)
                }
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                عنوان الرسالة
              </label>
              <input
                type="text"
                value={content.about.missionTitle}
                onChange={(e) =>
                  updateAboutField("missionTitle", e.target.value)
                }
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm mb-2 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
              <textarea
                rows={4}
                value={content.about.missionText}
                onChange={(e) =>
                  updateAboutField("missionText", e.target.value)
                }
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                عنوان الرؤية
              </label>
              <input
                type="text"
                value={content.about.visionTitle}
                onChange={(e) =>
                  updateAboutField("visionTitle", e.target.value)
                }
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm mb-2 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
              <textarea
                rows={4}
                value={content.about.visionText}
                onChange={(e) => updateAboutField("visionText", e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1.5">
              عنوان قسم القصة والنشأة
            </label>
            <input
              type="text"
              value={content.about.storyTitle}
              onChange={(e) => updateAboutField("storyTitle", e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm mb-2 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            />
            <textarea
              rows={4}
              value={content.about.storyText}
              onChange={(e) => updateAboutField("storyText", e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            />
          </div>

          <div className="space-y-3 pt-3 border-t border-[#E2E8F0]">
            <h3 className="text-sm font-bold text-[#0F172A]">المحاور والأهداف</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {content.about.pillars.map((pillar, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2"
                >
                  <input
                    type="text"
                    value={pillar.title}
                    onChange={(e) =>
                      updateAboutPillar(idx, { title: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-bold"
                  />
                  <textarea
                    rows={3}
                    value={pillar.description}
                    onChange={(e) =>
                      updateAboutPillar(idx, { description: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#E2E8F0]">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                عنوان دعوة الانضمام (CTA)
              </label>
              <input
                type="text"
                value={content.about.ctaTitle}
                onChange={(e) => updateAboutField("ctaTitle", e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                نص الزر والرابط
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={content.about.ctaButtonText}
                  onChange={(e) =>
                    updateAboutField("ctaButtonText", e.target.value)
                  }
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-xs"
                />
                <input
                  type="text"
                  dir="ltr"
                  value={content.about.ctaButtonHref}
                  onChange={(e) =>
                    updateAboutField("ctaButtonHref", e.target.value)
                  }
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-xs"
                />
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                وصف دعوة الانضمام
              </label>
              <textarea
                rows={2}
                value={content.about.ctaSubtitle}
                onChange={(e) =>
                  updateAboutField("ctaSubtitle", e.target.value)
                }
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>
          </div>
        </div>
      )}

      {/* LANDING COPY EDITOR */}
      {section === "LANDING" && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                الشارة العلوية في الواجهة (Hero)
              </label>
              <input
                type="text"
                value={content.landing.heroBadge}
                onChange={(e) => updateLandingField("heroBadge", e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                العنوان الثابت فوق الكلمة المتحركة
              </label>
              <input
                type="text"
                value={content.landing.heroTitle}
                onChange={(e) => updateLandingField("heroTitle", e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                السطر الفرعي في الواجهة
              </label>
              <input
                type="text"
                value={content.landing.heroSubtitle}
                onChange={(e) =>
                  updateLandingField("heroSubtitle", e.target.value)
                }
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#E2E8F0]">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                شارة القسم التعريفي
              </label>
              <input
                type="text"
                value={content.landing.aboutBadge}
                onChange={(e) =>
                  updateLandingField("aboutBadge", e.target.value)
                }
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                عنوان القسم التعريفي
              </label>
              <input
                type="text"
                value={content.landing.aboutHeading}
                onChange={(e) =>
                  updateLandingField("aboutHeading", e.target.value)
                }
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                نص القسم التعريفي
              </label>
              <textarea
                rows={3}
                value={content.landing.aboutText}
                onChange={(e) =>
                  updateLandingField("aboutText", e.target.value)
                }
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-[#E2E8F0]">
            <h3 className="text-sm font-bold text-[#0F172A]">
              ركائز المنصة الثلاث
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {content.landing.pillars.map((pillar, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2"
                >
                  <input
                    type="text"
                    value={pillar.title}
                    onChange={(e) =>
                      updateLandingPillar(idx, { title: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-bold"
                  />
                  <textarea
                    rows={3}
                    value={pillar.description}
                    onChange={(e) =>
                      updateLandingPillar(idx, { description: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#E2E8F0]">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                عنوان القسم الختامي (CTA)
              </label>
              <input
                type="text"
                value={content.landing.ctaTitle}
                onChange={(e) => updateLandingField("ctaTitle", e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                وصف القسم الختامي
              </label>
              <textarea
                rows={2}
                value={content.landing.ctaSubtitle}
                onChange={(e) =>
                  updateLandingField("ctaSubtitle", e.target.value)
                }
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                نص الزر الأساسي
              </label>
              <input
                type="text"
                value={content.landing.ctaPrimaryText}
                onChange={(e) =>
                  updateLandingField("ctaPrimaryText", e.target.value)
                }
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                نص الزر الثانوي
              </label>
              <input
                type="text"
                value={content.landing.ctaSecondaryText}
                onChange={(e) =>
                  updateLandingField("ctaSecondaryText", e.target.value)
                }
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
