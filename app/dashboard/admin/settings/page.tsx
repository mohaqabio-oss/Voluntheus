"use client";

import React, { useEffect, useState } from "react";
import {
  FileText,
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
  Building2,
} from "lucide-react";
import { getMasterAdminSettings, updateMasterAdminSettings } from "@/lib/actions/settings";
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

export default function MasterAdminSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // General Settings Form Fields
  const [platformName, setPlatformName] = useState("Voluntheus");
  const [supportEmail, setSupportEmail] = useState("support@voluntheus.org");
  const [termsOfUse, setTermsOfUse] = useState("");
  const [privacyPolicy, setPrivacyPolicy] = useState("");
  const [aboutUs, setAboutUs] = useState("");
  const [announcementBanner, setAnnouncementBanner] = useState("");
  const [isRegistrationOpen, setIsRegistrationOpen] = useState(true);

  // Landing Page Form Fields
  const [heroTitle, setHeroTitle] = useState("");
  const [heroSubtitle, setHeroSubtitle] = useState("");
  const [aboutPlatformText, setAboutPlatformText] = useState("");
  const [customShortcutUrl, setCustomShortcutUrl] = useState("");
  const [customShortcutText, setCustomShortcutText] = useState("");
  const [founders, setFounders] = useState<FounderMember[]>([]);

  // Categories State
  const [categories, setCategories] = useState<TeamCategoryWithCount[]>([]);
  const [newCatName, setNewCatName] = useState("");
  const [newCatSlug, setNewCatSlug] = useState("");
  const [catActionLoading, setCatActionLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<
    "GENERAL" | "LANDING" | "CATEGORIES" | "OVERSIGHT" | "TERMS" | "PRIVACY" | "ABOUT"
  >("GENERAL");

  const loadData = async () => {
    setLoading(true);
    const [generalRes, landingRes, catRes] = await Promise.all([
      getMasterAdminSettings(),
      getLandingPageSettings(),
      getTeamCategories(),
    ]);

    if (generalRes.success && generalRes.data) {
      setPlatformName(generalRes.data.platformName || "Voluntheus");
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

    setLoading(false);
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

      setSaving(false);

      if (generalRes.success && landingRes.success) {
        setSuccess(true);
        setTimeout(() => setSuccess(false), 4000);
      } else {
        setError(
          generalRes.error || landingRes.error || "Failed to update platform settings"
        );
      }
    } catch (err: any) {
      setSaving(false);
      setError(err.message || "An unexpected error occurred while saving");
    }
  };

  // Founder manipulation handlers
  const handleAddFounder = () => {
    setFounders([
      ...founders,
      {
        name: "New Leader / Founder",
        role: "Coordinator",
        bio: "Brief description of background and contribution to the voluntary initiative.",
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

  // Category manipulation handlers
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    setCatActionLoading(true);
    setError(null);

    const res = await createTeamCategory({
      name: newCatName.trim(),
      slug: newCatSlug.trim() || undefined,
    });

    setCatActionLoading(false);

    if (res.success) {
      setNewCatName("");
      setNewCatSlug("");
      const updatedCats = await getTeamCategories();
      if (updatedCats.success) {
        setCategories(updatedCats.data);
      }
    } else {
      setError(res.error || "Failed to create category");
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm("Are you sure you want to delete this category? Teams with this category will become unclassified.")) {
      return;
    }

    setCatActionLoading(true);
    setError(null);

    const res = await deleteTeamCategory(id);
    setCatActionLoading(false);

    if (res.success) {
      setCategories(categories.filter((c) => c.id !== id));
    } else {
      setError(res.error || "Failed to delete category");
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-brand-dark">
              Master Admin CMS & System Settings
            </h1>
            <span className="text-xs font-bold bg-brand-navy text-white px-2.5 py-0.5 rounded-full">
              Platform Control
            </span>
          </div>
          <p className="text-sm text-brand-muted mt-0.5">
            Manage public landing page, team classifications, static legal pages, and platform controls.
          </p>
        </div>

        <button
          onClick={() => handleSave()}
          disabled={saving || loading}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-orange px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-brand-orange-hover transition-colors disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? "Saving Changes..." : "Save All Settings"}</span>
        </button>
      </div>

      {success && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>Platform settings, Landing Page configurations, and CMS updated successfully!</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Tabs Navigation */}
      <div className="flex border-b border-slate-200 gap-2 text-xs font-semibold overflow-x-auto">
        <button
          onClick={() => setActiveTab("GENERAL")}
          className={`pb-3 px-3 border-b-2 transition-all whitespace-nowrap ${
            activeTab === "GENERAL"
              ? "border-brand-orange text-brand-orange"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          General & System
        </button>
        <button
          onClick={() => setActiveTab("LANDING")}
          className={`pb-3 px-3 border-b-2 transition-all whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === "LANDING"
              ? "border-brand-orange text-brand-orange"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Layout className="h-3.5 w-3.5" />
          <span>Landing Page Config</span>
        </button>
        <button
          onClick={() => setActiveTab("CATEGORIES")}
          className={`pb-3 px-3 border-b-2 transition-all whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === "CATEGORIES"
              ? "border-brand-orange text-brand-orange"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Tag className="h-3.5 w-3.5" />
          <span>Categories Management</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("OVERSIGHT")}
          className={`pb-3 px-3 border-b-2 transition-all whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === "OVERSIGHT"
              ? "border-[#0D9488] text-[#0D9488]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>الجهات الراعية والرقابة</span>
        </button>
        <button
          onClick={() => setActiveTab("TERMS")}
          className={`pb-3 px-3 border-b-2 transition-all whitespace-nowrap ${
            activeTab === "TERMS"
              ? "border-brand-orange text-brand-orange"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Terms of Use CMS
        </button>
        <button
          onClick={() => setActiveTab("PRIVACY")}
          className={`pb-3 px-3 border-b-2 transition-all whitespace-nowrap ${
            activeTab === "PRIVACY"
              ? "border-brand-orange text-brand-orange"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Privacy Policy CMS
        </button>
        <button
          onClick={() => setActiveTab("ABOUT")}
          className={`pb-3 px-3 border-b-2 transition-all whitespace-nowrap ${
            activeTab === "ABOUT"
              ? "border-brand-orange text-brand-orange"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          About Platform CMS
        </button>
      </div>

      {loading && (
        <div className="py-16 text-center text-sm font-mono text-brand-muted animate-pulse">
          Loading system settings...
        </div>
      )}

      {!loading && activeTab === "OVERSIGHT" && <OversightAdminPanel />}

      {!loading && activeTab !== "OVERSIGHT" && (
        <form onSubmit={handleSave} className="space-y-6">
          {/* TAB 1: GENERAL */}
          {activeTab === "GENERAL" && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
              <h2 className="text-base font-bold text-brand-navy">General System Controls</h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    Platform Public Name
                  </label>
                  <div className="relative">
                    <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={platformName}
                      onChange={(e) => setPlatformName(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange font-semibold text-brand-dark"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    Global Support Email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="email"
                      value={supportEmail}
                      onChange={(e) => setSupportEmail(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange font-semibold text-brand-dark"
                      required
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Global System Announcement Banner (Optional)
                </label>
                <div className="relative">
                  <BellRing className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <textarea
                    value={announcementBanner}
                    onChange={(e) => setAnnouncementBanner(e.target.value)}
                    rows={2}
                    placeholder="e.g. Scheduled database maintenance this Friday at 02:00 UTC."
                    className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-brand-dark block">Open Registration</span>
                  <span className="text-[11px] text-brand-muted">
                    Allow new volunteers to register public accounts without admin invite.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsRegistrationOpen(!isRegistrationOpen)}
                  className="text-brand-orange focus:outline-none"
                >
                  {isRegistrationOpen ? (
                    <ToggleRight className="h-8 w-8 fill-brand-orange text-brand-orange" />
                  ) : (
                    <ToggleLeft className="h-8 w-8 text-slate-400" />
                  )}
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: LANDING PAGE CONFIG */}
          {activeTab === "LANDING" && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-base font-bold text-brand-navy">Hero Section Content</h2>
                    <p className="text-xs text-brand-muted">Configure the primary headline and subtitle rendered on the public homepage.</p>
                  </div>
                  <a
                    href="/"
                    target="_blank"
                    className="text-xs font-semibold text-brand-orange hover:underline flex items-center gap-1"
                  >
                    <span>Preview Homepage</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    Hero Main Headline (Title)
                  </label>
                  <input
                    type="text"
                    value={heroTitle}
                    onChange={(e) => setHeroTitle(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-3 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange font-bold text-brand-dark"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    Hero Subtitle (Elevator Pitch)
                  </label>
                  <textarea
                    value={heroSubtitle}
                    onChange={(e) => setHeroSubtitle(e.target.value)}
                    rows={3}
                    className="w-full rounded-xl border border-slate-200 p-3 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    About Platform Mission Text
                  </label>
                  <textarea
                    value={aboutPlatformText}
                    onChange={(e) => setAboutPlatformText(e.target.value)}
                    rows={4}
                    className="w-full rounded-xl border border-slate-200 p-3 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  />
                </div>
              </div>

              {/* Custom Shortcut Card Settings */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
                <div>
                  <h2 className="text-base font-bold text-brand-navy flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-brand-orange" />
                    <span>Custom Shortcut & Founding Partner Link</span>
                  </h2>
                  <p className="text-xs text-brand-muted mt-0.5">
                    Configure an optional custom shortcut link shown in the navbar and landing page.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                      Shortcut Label / Organization Name
                    </label>
                    <input
                      type="text"
                      value={customShortcutText}
                      onChange={(e) => setCustomShortcutText(e.target.value)}
                      placeholder="e.g. Partner Organization"
                      className="w-full rounded-xl border border-slate-200 p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                      Destination URL
                    </label>
                    <input
                      type="url"
                      value={customShortcutUrl}
                      onChange={(e) => setCustomShortcutUrl(e.target.value)}
                      placeholder="https://example.org"
                      className="w-full rounded-xl border border-slate-200 p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Founding Team JSON Editor */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-base font-bold text-brand-navy flex items-center gap-2">
                      <Users className="h-4 w-4 text-brand-orange" />
                      <span>Founders & Core Leadership Showcase</span>
                    </h2>
                    <p className="text-xs text-brand-muted">
                      Add, remove, or modify founding leaders displayed on the public landing page.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddFounder}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-brand-navy hover:text-white text-brand-navy text-xs font-bold transition-all"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Member</span>
                  </button>
                </div>

                <div className="space-y-4">
                  {founders.map((f, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3 relative group"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 font-mono">
                          Member #{i + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveFounder(i)}
                          className="text-xs text-red-500 hover:text-red-700 font-semibold flex items-center gap-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                            Name / Organization
                          </label>
                          <input
                            type="text"
                            value={f.name}
                            onChange={(e) => handleUpdateFounder(i, "name", e.target.value)}
                            className="w-full rounded-lg border border-slate-200 p-2 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-brand-orange font-semibold"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                            Role / Title
                          </label>
                          <input
                            type="text"
                            value={f.role}
                            onChange={(e) => handleUpdateFounder(i, "role", e.target.value)}
                            className="w-full rounded-lg border border-slate-200 p-2 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-brand-orange"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                          Short Bio
                        </label>
                        <textarea
                          value={f.bio}
                          onChange={(e) => handleUpdateFounder(i, "bio", e.target.value)}
                          rows={2}
                          className="w-full rounded-lg border border-slate-200 p-2 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-brand-orange"
                        />
                      </div>
                    </div>
                  ))}

                  {founders.length === 0 && (
                    <div className="p-8 text-center border border-dashed border-slate-200 rounded-xl text-xs text-slate-400">
                      No founders listed. Click "Add Member" above to create one.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: CATEGORIES MANAGEMENT */}
          {activeTab === "CATEGORIES" && (
            <div className="space-y-6">
              {/* Add New Category Card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
                <div>
                  <h2 className="text-base font-bold text-brand-navy flex items-center gap-2">
                    <Plus className="h-4 w-4 text-brand-orange" />
                    <span>Add New Team Classification</span>
                  </h2>
                  <p className="text-xs text-brand-muted mt-0.5">
                    Create dynamic categories to organize volunteer teams (e.g., "Disaster Relief", "Education", "Healthcare Logistics").
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                      Category Display Name
                    </label>
                    <input
                      type="text"
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="e.g. Emergency & Disaster Relief"
                      className="w-full rounded-xl border border-slate-200 p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                      URL Slug (Optional - Auto-generated if left blank)
                    </label>
                    <input
                      type="text"
                      value={newCatSlug}
                      onChange={(e) => setNewCatSlug(e.target.value)}
                      placeholder="e.g. emergency-relief"
                      className="w-full rounded-xl border border-slate-200 p-2.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-brand-orange"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleCreateCategory}
                    disabled={catActionLoading || !newCatName.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-navy text-white text-xs font-bold hover:bg-brand-navy-light disabled:opacity-50 transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5 text-brand-orange" />
                    <span>Create Category</span>
                  </button>
                </div>
              </div>

              {/* Categories List */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-base font-bold text-brand-navy">Active Team Classifications</h2>
                    <p className="text-xs text-brand-muted">
                      {categories.length} categories currently available in the public teams directory.
                    </p>
                  </div>
                  <a
                    href="/explore/teams"
                    target="_blank"
                    className="text-xs font-semibold text-brand-orange hover:underline flex items-center gap-1"
                  >
                    <span>View Live Directory</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                <div className="space-y-2">
                  {categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 hover:border-slate-300 transition-all text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <Tag className="h-4 w-4 text-brand-orange shrink-0" />
                        <div>
                          <span className="font-bold text-brand-dark block text-xs">{cat.name}</span>
                          <span className="text-[11px] font-mono text-slate-400">/explore/teams?category={cat.slug}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="bg-white border border-slate-200 px-2 py-0.5 rounded text-[11px] font-mono text-slate-600">
                          {cat._count?.teams ?? 0} Teams
                        </span>

                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat.id)}
                          disabled={catActionLoading}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          title="Delete Category"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}

                  {categories.length === 0 && (
                    <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                      No categories created yet. Add one using the form above.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: TERMS OF USE */}
          {activeTab === "TERMS" && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-base font-bold text-brand-navy">Terms of Service Markdown CMS</h2>
                  <p className="text-xs text-brand-muted">Edit legal markdown content rendered on `/terms`</p>
                </div>
                <a
                  href="/terms"
                  target="_blank"
                  className="text-xs font-semibold text-brand-orange hover:underline"
                >
                  Preview Live Page ↗
                </a>
              </div>

              <textarea
                value={termsOfUse}
                onChange={(e) => setTermsOfUse(e.target.value)}
                rows={16}
                className="w-full rounded-xl border border-slate-200 p-4 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
              />
            </div>
          )}

          {/* TAB 5: PRIVACY POLICY */}
          {activeTab === "PRIVACY" && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-base font-bold text-brand-navy">Privacy Policy Markdown CMS</h2>
                  <p className="text-xs text-brand-muted">Edit data governance markdown rendered on `/privacy`</p>
                </div>
                <a
                  href="/privacy"
                  target="_blank"
                  className="text-xs font-semibold text-brand-orange hover:underline"
                >
                  Preview Live Page ↗
                </a>
              </div>

              <textarea
                value={privacyPolicy}
                onChange={(e) => setPrivacyPolicy(e.target.value)}
                rows={16}
                className="w-full rounded-xl border border-slate-200 p-4 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
              />
            </div>
          )}

          {/* TAB 6: ABOUT US */}
          {activeTab === "ABOUT" && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-base font-bold text-brand-navy">About Platform Mission CMS</h2>
                  <p className="text-xs text-brand-muted">Edit mission and background text rendered on `/about`</p>
                </div>
                <a
                  href="/about"
                  target="_blank"
                  className="text-xs font-semibold text-brand-orange hover:underline"
                >
                  Preview Live Page ↗
                </a>
              </div>

              <textarea
                value={aboutUs}
                onChange={(e) => setAboutUs(e.target.value)}
                rows={12}
                className="w-full rounded-xl border border-slate-200 p-4 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
              />
            </div>
          )}
        </form>
      )}
    </div>
  );
}
