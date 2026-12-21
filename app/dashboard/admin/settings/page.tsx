"use client";

import React, { useEffect, useState } from "react";
import {
  Save,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  ToggleLeft,
  ToggleRight,
  BellRing,
  Globe,
  Mail,
  Layout,
  Tag,
  Plus,
  Trash2,
  ExternalLink,
  Sparkles,
  Users,
  Handshake,
  FileEdit,
} from "lucide-react";
import {
  getMasterAdminSettings,
  updateMasterAdminSettings,
} from "@/lib/actions/settings";
import {
  getLandingPageSettings,
  updateLandingPageSettings,
  FounderMember,
} from "@/lib/actions/landing";
import {
  getTeamCategories,
  createTeamCategory,
  deleteTeamCategory,
  TeamCategoryWithCount,
} from "@/lib/actions/categories";
import { OversightAdminPanel } from "@/components/admin/oversight-admin-panel";
import { PartnersAdminPanel } from "@/components/admin/partners-admin-panel";
import { SiteContentAdminPanel } from "@/components/admin/site-content-admin-panel";

type AdminSettingsTab =
  | "GENERAL"
  | "SITE_CONTENT"
  | "PARTNERS"
  | "LANDING"
  | "CATEGORIES"
  | "OVERSIGHT"
  | "TERMS"
  | "PRIVACY"
  | "ABOUT";

export default function MasterAdminSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // الإعدادات العامة للمنصة
  const [platformName, setPlatformName] = useState("فولنثيوس");
  const [supportEmail, setSupportEmail] = useState("support@voluntheus.org");
  const [termsOfUse, setTermsOfUse] = useState("");
  const [privacyPolicy, setPrivacyPolicy] = useState("");
  const [aboutUs, setAboutUs] = useState("");
  const [announcementBanner, setAnnouncementBanner] = useState("");
  const [isRegistrationOpen, setIsRegistrationOpen] = useState(true);

  // إعدادات الصفحة الرئيسية القديمة والمؤسسين
  const [heroTitle, setHeroTitle] = useState("");
  const [heroSubtitle, setHeroSubtitle] = useState("");
  const [aboutPlatformText, setAboutPlatformText] = useState("");
  const [customShortcutUrl, setCustomShortcutUrl] = useState("");
  const [customShortcutText, setCustomShortcutText] = useState("");
  const [founders, setFounders] = useState<FounderMember[]>([]);

  // تصنيفات الفرق
  const [categories, setCategories] = useState<TeamCategoryWithCount[]>([]);
  const [newCatName, setNewCatName] = useState("");
  const [newCatSlug, setNewCatSlug] = useState("");
  const [catActionLoading, setCatActionLoading] = useState(false);
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<string | null>(
    null
  );

  const [activeTab, setActiveTab] = useState<AdminSettingsTab>("GENERAL");

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [generalRes, landingRes, catRes] = await Promise.all([
        getMasterAdminSettings(),
        getLandingPageSettings(),
        getTeamCategories(),
      ]);

      if (generalRes.success && generalRes.data) {
        setPlatformName(generalRes.data.platformName || "فولنثيوس");
        setSupportEmail(generalRes.data.supportEmail || "support@voluntheus.org");
        setTermsOfUse(generalRes.data.termsOfUse || "");
        setPrivacyPolicy(generalRes.data.privacyPolicy || "");
        setAboutUs(generalRes.data.aboutUs || "");
        setAnnouncementBanner(generalRes.data.announcementBanner || "");
        setIsRegistrationOpen(generalRes.data.isRegistrationOpen ?? true);
      }

      if (landingRes.success && landingRes.data) {
        setHeroTitle(landingRes.data.heroTitle || "");
        setHeroSubtitle(landingRes.data.heroSubtitle || "");
        setAboutPlatformText(landingRes.data.aboutPlatformText || "");
        setCustomShortcutUrl(landingRes.data.customShortcutUrl || "");
        setCustomShortcutText(landingRes.data.customShortcutText || "");
        setFounders(landingRes.data.foundersJson || []);
      }

      if (catRes.success && catRes.data) {
        setCategories(catRes.data);
      }
    } catch {
      setError("تعذر تحميل إعدادات المنصة. يرجى إعادة المحاولة.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(false);

    try {
      const [generalRes, landingRes] = await Promise.all([
        updateMasterAdminSettings({
          platformName: platformName.trim(),
          supportEmail: supportEmail.trim(),
          termsOfUse,
          privacyPolicy,
          aboutUs,
          announcementBanner: announcementBanner.trim() || null,
          isRegistrationOpen,
        }),
        updateLandingPageSettings({
          heroTitle: heroTitle.trim(),
          heroSubtitle: heroSubtitle.trim(),
          aboutPlatformText: aboutPlatformText.trim(),
          customShortcutUrl: customShortcutUrl.trim(),
          customShortcutText: customShortcutText.trim(),
          foundersJson: founders,
        }),
      ]);

      if (generalRes.success && landingRes.success) {
        setSuccess(true);
        setTimeout(() => setSuccess(false), 4000);
      } else {
        setError(
          generalRes.error ||
            landingRes.error ||
            "تعذر تحديث إعدادات المنصة."
        );
      }
    } catch (err: any) {
      setError(err?.message || "حدث خطأ غير متوقع أثناء الحفظ.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddFounder = () => {
    setFounders([
      ...founders,
      {
        name: "عضو مؤسس جديد",
        role: "منسق رئيسي",
        bio: "نبذة مختصرة عن الدور والمساهمة في تأسيس المنصة.",
        avatarUrl: null,
      },
    ]);
  };

  const handleRemoveFounder = (index: number) => {
    setFounders(founders.filter((_, i) => i !== index));
  };

  const handleUpdateFounder = (
    index: number,
    field: keyof FounderMember,
    value: string
  ) => {
    const next = [...founders];
    next[index] = { ...next[index], [field]: value };
    setFounders(next);
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    setCatActionLoading(true);
    setError(null);
    try {
      const res = await createTeamCategory({
        name: newCatName.trim(),
        slug: newCatSlug.trim() || undefined,
      });

      if (res.success) {
        setNewCatName("");
        setNewCatSlug("");
        const updatedCats = await getTeamCategories();
        if (updatedCats.success) {
          setCategories(updatedCats.data);
        }
      } else {
        setError(res.error || "تعذر إنشاء التصنيف.");
      }
    } catch {
      setError("حدث خطأ أثناء إنشاء التصنيف.");
    } finally {
      setCatActionLoading(false);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    setCatActionLoading(true);
    setError(null);
    try {
      const res = await deleteTeamCategory(id);
      if (res.success) {
        setCategories(categories.filter((c) => c.id !== id));
        setConfirmDeleteCatId(null);
      } else {
        setError(res.error || "تعذر حذف التصنيف.");
      }
    } catch {
      setError("حدث خطأ أثناء حذف التصنيف.");
    } finally {
      setCatActionLoading(false);
    }
  };

  const isStandalonePanel =
    activeTab === "OVERSIGHT" ||
    activeTab === "PARTNERS" ||
    activeTab === "SITE_CONTENT";

  const tabs: Array<{
    id: AdminSettingsTab;
    label: string;
    icon?: React.ElementType;
  }> = [
    { id: "GENERAL", label: "الإعدادات العامة" },
    { id: "SITE_CONTENT", label: "التذييل ومحتوى الصفحات", icon: FileEdit },
    { id: "PARTNERS", label: "الشركاء والرعاة", icon: Handshake },
    { id: "LANDING", label: "المؤسسون والاختصار", icon: Layout },
    { id: "CATEGORIES", label: "تصنيفات الفرق", icon: Tag },
    { id: "OVERSIGHT", label: "الجهات الراعية والرقابة", icon: ShieldCheck },
    { id: "TERMS", label: "شروط الاستخدام" },
    { id: "PRIVACY", label: "سياسة الخصوصية" },
    { id: "ABOUT", label: "نص تعريفي إضافي" },
  ];

  return (
    <div dir="rtl" className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E2E8F0] pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
              إعدادات المنصة وإدارة المحتوى
            </h1>
            <span className="text-[11px] font-bold bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488] px-2.5 py-0.5 rounded-full">
              تحكم مدير النظام
            </span>
          </div>
          <p className="text-sm text-[#475569] mt-0.5">
            إدارة التذييل ونصوص الصفحات العامة والشركاء والرعاة وتصنيفات الفرق والجهات الرقابية.
          </p>
        </div>

        {!isStandalonePanel && (
          <button
            type="button"
            onClick={() => handleSave()}
            disabled={saving || loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#0F766E] transition-colors disabled:opacity-50 cursor-pointer shrink-0"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? "جاري حفظ التغييرات..." : "حفظ الإعدادات"}</span>
          </button>
        )}
      </div>

      {success && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>تم تحديث إعدادات المنصة والمحتوى بنجاح.</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Tabs Navigation */}
      <div className="flex border-b border-[#E2E8F0] gap-1 text-xs font-semibold overflow-x-auto pb-px">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 px-3 border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                active
                  ? "border-[#0D9488] text-[#0D9488]"
                  : "border-transparent text-[#475569] hover:text-[#0F172A]"
              }`}
            >
              {Icon && <Icon className="h-3.5 w-3.5" />}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {loading && !isStandalonePanel && (
        <div className="py-16 text-center text-sm text-[#475569] animate-pulse">
          جاري تحميل إعدادات النظام...
        </div>
      )}

      {activeTab === "OVERSIGHT" && <OversightAdminPanel />}
      {activeTab === "PARTNERS" && <PartnersAdminPanel />}
      {activeTab === "SITE_CONTENT" && <SiteContentAdminPanel />}

      {!loading && !isStandalonePanel && (
        <form onSubmit={handleSave} className="space-y-6">
          {/* TAB 1: GENERAL */}
          {activeTab === "GENERAL" && (
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-5">
              <h2 className="text-base font-bold text-[#0F172A]">
                ضوابط النظام العامة
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                    الاسم العام للمنصة
                  </label>
                  <div className="relative">
                    <Globe className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={platformName}
                      onChange={(e) => setPlatformName(e.target.value)}
                      className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] ps-9 pe-3 py-2.5 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488] font-semibold text-[#0F172A]"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                    البريد الإلكتروني للدعم الفني
                  </label>
                  <div className="relative">
                    <Mail className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="email"
                      dir="ltr"
                      value={supportEmail}
                      onChange={(e) => setSupportEmail(e.target.value)}
                      className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] ps-9 pe-3 py-2.5 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488] font-semibold text-[#0F172A]"
                      required
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                  شريط التنبيه العام للمنصة (اختياري)
                </label>
                <div className="relative">
                  <BellRing className="absolute start-3 top-3 h-4 w-4 text-slate-400" />
                  <textarea
                    value={announcementBanner}
                    onChange={(e) => setAnnouncementBanner(e.target.value)}
                    rows={2}
                    placeholder="مثال: توجد صيانة مجدولة للنظام يوم الجمعة القادمة الساعة 02:00 فجراً."
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] ps-9 pe-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-bold text-[#0F172A] block">
                    فتح التسجيل العام
                  </span>
                  <span className="text-[11px] text-[#475569]">
                    السماح للمتطوعين والفرق الجديدة بإنشاء حسابات دون دعوة مسبقة.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsRegistrationOpen(!isRegistrationOpen)}
                  className="text-[#0D9488] focus:outline-none cursor-pointer"
                  aria-label="تبديل حالة التسجيل العام"
                >
                  {isRegistrationOpen ? (
                    <ToggleRight className="h-9 w-9 text-[#0D9488]" />
                  ) : (
                    <ToggleLeft className="h-9 w-9 text-slate-400" />
                  )}
                </button>
              </div>
            </div>
          )}

          {/* TAB: LANDING FOUNDERS & SHORTCUT */}
          {activeTab === "LANDING" && (
            <div className="space-y-6">
              {/* Custom Shortcut Card Settings */}
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                  <div>
                    <h2 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-[#0D9488]" />
                      <span>الاختصار المخصص ورابط الشريك المؤسس</span>
                    </h2>
                    <p className="text-xs text-[#475569] mt-0.5">
                      يظهر هذا الرابط الاختياري في شريط التنقل العلوي والصفحة الرئيسية.
                    </p>
                  </div>
                  <a
                    href="/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-[#0D9488] hover:underline flex items-center gap-1"
                  >
                    <span>معاينة الرئيسية</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                      اسم الاختصار / الجهة
                    </label>
                    <input
                      type="text"
                      value={customShortcutText}
                      onChange={(e) => setCustomShortcutText(e.target.value)}
                      placeholder="مثال: فريق بروميثيوس التطوعي"
                      className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488] font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                      الرابط الهدف
                    </label>
                    <input
                      type="url"
                      dir="ltr"
                      value={customShortcutUrl}
                      onChange={(e) => setCustomShortcutUrl(e.target.value)}
                      placeholder="https://example.org"
                      className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                    />
                  </div>
                </div>
              </div>

              {/* Founding Team JSON Editor */}
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                  <div>
                    <h2 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
                      <Users className="h-4 w-4 text-[#0D9488]" />
                      <span>فريق المؤسسين والقيادة</span>
                    </h2>
                    <p className="text-xs text-[#475569]">
                      إضافة أو تعديل أو حذف بطاقات المؤسسين المعروضة في الصفحة الرئيسية.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddFounder}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] hover:bg-teal-100/70 text-[#0D9488] text-xs font-bold transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>إضافة عضو</span>
                  </button>
                </div>

                <div className="space-y-4">
                  {founders.map((f, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#475569]">
                          عضو #{i + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveFounder(i)}
                          className="text-xs text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>حذف</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-[#475569] mb-1">
                            الاسم / الجهة
                          </label>
                          <input
                            type="text"
                            value={f.name}
                            onChange={(e) =>
                              handleUpdateFounder(i, "name", e.target.value)
                            }
                            className="w-full rounded-lg border border-[#E2E8F0] p-2 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-[#0D9488] font-semibold"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-[#475569] mb-1">
                            الدور / المسمى
                          </label>
                          <input
                            type="text"
                            value={f.role}
                            onChange={(e) =>
                              handleUpdateFounder(i, "role", e.target.value)
                            }
                            className="w-full rounded-lg border border-[#E2E8F0] p-2 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-[#0D9488]"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[#475569] mb-1">
                          نبذة مختصرة
                        </label>
                        <textarea
                          value={f.bio}
                          onChange={(e) =>
                            handleUpdateFounder(i, "bio", e.target.value)
                          }
                          rows={2}
                          className="w-full rounded-lg border border-[#E2E8F0] p-2 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-[#0D9488]"
                        />
                      </div>
                    </div>
                  ))}

                  {founders.length === 0 && (
                    <div className="p-8 text-center border border-dashed border-[#CBD5E1] rounded-xl text-xs text-[#64748B]">
                      لا يوجد مؤسسون مضافون حالياً. اضغط «إضافة عضو» لإنشاء بطاقة جديدة.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB: CATEGORIES MANAGEMENT */}
          {activeTab === "CATEGORIES" && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-4">
                <div>
                  <h2 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
                    <Plus className="h-4 w-4 text-[#0D9488]" />
                    <span>إضافة تصنيف فرق جديد</span>
                  </h2>
                  <p className="text-xs text-[#475569] mt-0.5">
                    أنشئ تصنيفات مرنة لتنظيم الفرق التطوعية والعلمية داخل دليل الفرق العام.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                      اسم التصنيف الظاهر
                    </label>
                    <input
                      type="text"
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="مثال: الإغاثة والطوارئ"
                      className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                      المعرف النصي للرابط (اختياري)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={newCatSlug}
                      onChange={(e) => setNewCatSlug(e.target.value)}
                      placeholder="emergency-relief"
                      className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleCreateCategory}
                    disabled={catActionLoading || !newCatName.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0D9488] text-white text-xs font-bold hover:bg-[#0F766E] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>إنشاء التصنيف</span>
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                  <div>
                    <h2 className="text-base font-bold text-[#0F172A]">
                      تصنيفات الفرق النشطة
                    </h2>
                    <p className="text-xs text-[#475569]">
                      يوجد حالياً {categories.length} تصنيفاً متاحاً في دليل الفرق العام.
                    </p>
                  </div>
                  <a
                    href="/explore/teams"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-[#0D9488] hover:underline flex items-center gap-1"
                  >
                    <span>عرض الدليل العام</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                <div className="space-y-2">
                  {categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Tag className="h-4 w-4 text-[#0D9488] shrink-0" />
                        <div className="min-w-0">
                          <span className="font-bold text-[#0F172A] block truncate">
                            {cat.name}
                          </span>
                          <span
                            dir="ltr"
                            className="text-[11px] text-[#64748B] block truncate"
                          >
                            /explore/teams?category={cat.slug}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="bg-white border border-[#E2E8F0] px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-[#475569] tabular-nums">
                          {cat._count?.teams ?? 0} فريق
                        </span>

                        {confirmDeleteCatId === cat.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={catActionLoading}
                              onClick={() => handleDeleteCategory(cat.id)}
                              className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold hover:bg-rose-700 disabled:opacity-50"
                            >
                              تأكيد
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCatId(null)}
                              className="px-2 py-1 rounded-lg border border-[#E2E8F0] bg-white text-[#475569] text-[11px]"
                            >
                              إلغاء
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCatId(cat.id)}
                            disabled={catActionLoading}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="حذف التصنيف"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}

                  {categories.length === 0 && (
                    <div className="py-8 text-center text-xs text-[#64748B] border border-dashed border-[#CBD5E1] rounded-xl">
                      لا توجد تصنيفات مضافة حالياً. استخدم النموذج أعلاه لإضافة أول تصنيف.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB: TERMS OF USE */}
          {activeTab === "TERMS" && (
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                <div>
                  <h2 className="text-base font-bold text-[#0F172A]">
                    محرر شروط الاستخدام
                  </h2>
                  <p className="text-xs text-[#475569]">
                    تحرير نص الشروط والأحكام المعروض في صفحة /terms.
                  </p>
                </div>
                <a
                  href="/terms"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-[#0D9488] hover:underline flex items-center gap-1"
                >
                  <span>معاينة الصفحة</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              <textarea
                value={termsOfUse}
                onChange={(e) => setTermsOfUse(e.target.value)}
                rows={16}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>
          )}

          {/* TAB: PRIVACY POLICY */}
          {activeTab === "PRIVACY" && (
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                <div>
                  <h2 className="text-base font-bold text-[#0F172A]">
                    محرر سياسة الخصوصية
                  </h2>
                  <p className="text-xs text-[#475569]">
                    تحرير نص حوكمة البيانات والخصوصية المعروض في صفحة /privacy.
                  </p>
                </div>
                <a
                  href="/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-[#0D9488] hover:underline flex items-center gap-1"
                >
                  <span>معاينة الصفحة</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              <textarea
                value={privacyPolicy}
                onChange={(e) => setPrivacyPolicy(e.target.value)}
                rows={16}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>
          )}

          {/* TAB: EXTRA ABOUT TEXT */}
          {activeTab === "ABOUT" && (
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                <div>
                  <h2 className="text-base font-bold text-[#0F172A]">
                    نص تعريفي إضافي لصفحة «عن المنصة»
                  </h2>
                  <p className="text-xs text-[#475569]">
                    نص اختياري يُعرض أسفل القصة الأساسية في صفحة /about. لتحرير الرسالة والرؤية والقصة بالكامل استخدم تبويب «التذييل ومحتوى الصفحات».
                  </p>
                </div>
                <a
                  href="/about"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-[#0D9488] hover:underline flex items-center gap-1 shrink-0"
                >
                  <span>معاينة الصفحة</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              <textarea
                value={aboutUs}
                onChange={(e) => setAboutUs(e.target.value)}
                rows={12}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>
          )}
        </form>
      )}
    </div>
  );
}
