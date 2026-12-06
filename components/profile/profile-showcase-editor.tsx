"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  AlertCircle,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  HeartHandshake,
  Link2,
  Loader2,
  Mail,
  Pencil,
  Phone,
  Plus,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlatformIcon } from "@/components/profile/platform-icon";
import {
  createProfileEntry,
  createProfileLink,
  deleteProfileEntry,
  deleteProfileLink,
  getProfileShowcase,
  updateProfileEntry,
  updateProfileLink,
  updatePublicContact,
} from "@/lib/actions/profile-showcase";
import {
  detectLinkPlatform,
  ENTRY_TYPE_META,
  getPlatformLabelAr,
  MAX_PROFILE_LINKS,
  type ProfileEntryDTO,
  type ProfileEntryTypeValue,
  type ProfileLinkDTO,
  type ProfileShowcaseScope,
} from "@/lib/profile-platforms";

interface ProfileShowcaseEditorProps {
  scope: ProfileShowcaseScope;
  title?: string;
  subtitle?: string;
}

function toDateInputValue(iso: string | null): string {
  if (!iso) return "";
  return iso.slice(0, 10);
}

function formatArabicDateRange(
  startIso: string | null,
  endIso: string | null,
  isCurrent: boolean
): string | null {
  if (!startIso && !endIso && !isCurrent) return null;
  const fmt = (val: string) =>
    new Date(val).toLocaleDateString("ar-EG", {
      year: "numeric",
      month: "short",
    });

  if (startIso && isCurrent) {
    return `${fmt(startIso)} — حتى الآن`;
  }
  if (startIso && endIso) {
    return `${fmt(startIso)} — ${fmt(endIso)}`;
  }
  if (startIso) {
    return fmt(startIso);
  }
  if (endIso) {
    return fmt(endIso);
  }
  return isCurrent ? "مستمر حتى الآن" : null;
}

export function ProfileShowcaseEditor({
  scope,
  title,
  subtitle,
}: ProfileShowcaseEditorProps) {
  const scopeKey = scope.kind === "TEAM" ? `team:${scope.teamId}` : "user";

  const [loading, setLoading] = useState(true);
  const [entries, setEntries] = useState<ProfileEntryDTO[]>([]);
  const [links, setLinks] = useState<ProfileLinkDTO[]>([]);
  const [publicEmail, setPublicEmail] = useState("");
  const [publicPhone, setPublicPhone] = useState("");
  const [showPublicContact, setShowPublicContact] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [savingContact, setSavingContact] = useState(false);

  // Entry Modal State
  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<ProfileEntryDTO | null>(null);
  const [entryType, setEntryType] = useState<ProfileEntryTypeValue>("CERTIFICATE");
  const [entryTitle, setEntryTitle] = useState("");
  const [entryOrganization, setEntryOrganization] = useState("");
  const [entryBadge, setEntryBadge] = useState("");
  const [entryStartDate, setEntryStartDate] = useState("");
  const [entryEndDate, setEntryEndDate] = useState("");
  const [entryIsCurrent, setEntryIsCurrent] = useState(false);
  const [entryHours, setEntryHours] = useState("");
  const [entryCredentialUrl, setEntryCredentialUrl] = useState("");
  const [entryDescription, setEntryDescription] = useState("");
  const [entryModalError, setEntryModalError] = useState<string | null>(null);
  const [savingEntry, setSavingEntry] = useState(false);

  // Link Modal State
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<ProfileLinkDTO | null>(null);
  const [linkLabel, setLinkLabel] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkModalError, setLinkModalError] = useState<string | null>(null);
  const [savingLink, setSavingLink] = useState(false);

  const stableScope: ProfileShowcaseScope = useMemo(
    () =>
      scope.kind === "TEAM"
        ? { kind: "TEAM", teamId: scope.teamId }
        : { kind: "USER" },
    [scope.kind, scope.kind === "TEAM" ? scope.teamId : ""]
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await getProfileShowcase(stableScope);
    if (res.success) {
      setEntries(res.entries);
      setLinks(res.links);
      setPublicEmail(res.contact.publicEmail || "");
      setPublicPhone(res.contact.publicPhone || "");
      setShowPublicContact(res.contact.showPublicContact);
    } else {
      setError(res.error);
    }
    setLoading(false);
  }, [stableScope]);

  useEffect(() => {
    loadData();
  }, [loadData, scopeKey]);

  const certificates = useMemo(
    () => entries.filter((e) => e.type === "CERTIFICATE"),
    [entries]
  );
  const competitions = useMemo(
    () => entries.filter((e) => e.type === "COMPETITION"),
    [entries]
  );
  const volunteering = useMemo(
    () => entries.filter((e) => e.type === "VOLUNTEERING"),
    [entries]
  );

  const openCreateEntryModal = (type: ProfileEntryTypeValue) => {
    setEditingEntry(null);
    setEntryType(type);
    setEntryTitle("");
    setEntryOrganization("");
    setEntryBadge("");
    setEntryStartDate("");
    setEntryEndDate("");
    setEntryIsCurrent(false);
    setEntryHours("");
    setEntryCredentialUrl("");
    setEntryDescription("");
    setEntryModalError(null);
    setEntryModalOpen(true);
  };

  const openEditEntryModal = (entry: ProfileEntryDTO) => {
    setEditingEntry(entry);
    setEntryType(entry.type);
    setEntryTitle(entry.title);
    setEntryOrganization(entry.organization);
    setEntryBadge(entry.badgeOrRank || "");
    setEntryStartDate(toDateInputValue(entry.startDate));
    setEntryEndDate(toDateInputValue(entry.endDate));
    setEntryIsCurrent(entry.isCurrent);
    setEntryHours(entry.hours !== null && entry.hours !== undefined ? String(entry.hours) : "");
    setEntryCredentialUrl(entry.credentialUrl || "");
    setEntryDescription(entry.description || "");
    setEntryModalError(null);
    setEntryModalOpen(true);
  };

  const handleSaveEntry = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSavingEntry(true);
    setEntryModalError(null);
    setError(null);
    setSuccess(null);

    const payload = {
      type: entryType,
      title: entryTitle.trim(),
      organization: entryOrganization.trim(),
      badgeOrRank: entryBadge.trim() || null,
      startDate: entryStartDate || null,
      endDate: entryIsCurrent ? null : entryEndDate || null,
      isCurrent: entryIsCurrent,
      hours: entryHours.trim() ? Number(entryHours.trim()) : null,
      credentialUrl: entryCredentialUrl.trim() || null,
      description: entryDescription.trim() || null,
    };

    const res = editingEntry
      ? await updateProfileEntry(stableScope, editingEntry.id, payload)
      : await createProfileEntry(stableScope, payload);

    setSavingEntry(false);

    if (!res.success) {
      setEntryModalError(res.error);
      return;
    }

    if (editingEntry) {
      setEntries((prev) =>
        prev.map((item) => (item.id === editingEntry.id ? res.entry : item))
      );
      setSuccess("تم تحديث السجل بنجاح وظهر في الملف العام.");
    } else {
      setEntries((prev) => [res.entry, ...prev]);
      setSuccess("تمت إضافة السجل بنجاح وسيظهر في الملف العام.");
    }

    setEntryModalOpen(false);
  };

  const handleDeleteEntry = async (entryId: string) => {
    setBusyId(entryId);
    setError(null);
    setSuccess(null);
    const res = await deleteProfileEntry(stableScope, entryId);
    setBusyId(null);

    if (!res.success) {
      setError(res.error);
      return;
    }

    setEntries((prev) => prev.filter((item) => item.id !== entryId));
    setSuccess("تم حذف السجل بنجاح.");
  };

  const openCreateLinkModal = () => {
    if (links.length >= MAX_PROFILE_LINKS) return;
    setEditingLink(null);
    setLinkLabel("");
    setLinkUrl("");
    setLinkModalError(null);
    setLinkModalOpen(true);
  };

  const openEditLinkModal = (link: ProfileLinkDTO) => {
    setEditingLink(link);
    setLinkLabel(link.label);
    setLinkUrl(link.url);
    setLinkModalError(null);
    setLinkModalOpen(true);
  };

  const handleSaveLink = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSavingLink(true);
    setLinkModalError(null);
    setError(null);
    setSuccess(null);

    const payload = {
      label: linkLabel.trim(),
      url: linkUrl.trim(),
    };

    const res = editingLink
      ? await updateProfileLink(stableScope, editingLink.id, payload)
      : await createProfileLink(stableScope, payload);

    setSavingLink(false);

    if (!res.success) {
      setLinkModalError(res.error);
      return;
    }

    if (editingLink) {
      setLinks((prev) =>
        prev.map((item) => (item.id === editingLink.id ? res.link : item))
      );
      setSuccess("تم تحديث الرابط بنجاح.");
    } else {
      setLinks((prev) => [...prev, res.link]);
      setSuccess("تمت إضافة الرابط بنجاح.");
    }

    setLinkModalOpen(false);
  };

  const handleDeleteLink = async (linkId: string) => {
    setBusyId(linkId);
    setError(null);
    setSuccess(null);
    const res = await deleteProfileLink(stableScope, linkId);
    setBusyId(null);

    if (!res.success) {
      setError(res.error);
      return;
    }

    setLinks((prev) => prev.filter((item) => item.id !== linkId));
    setSuccess("تم حذف الرابط بنجاح.");
  };

  const handleSaveContact = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSavingContact(true);
    setError(null);
    setSuccess(null);

    const res = await updatePublicContact(stableScope, {
      publicEmail: publicEmail.trim() || null,
      publicPhone: publicPhone.trim() || null,
      showPublicContact,
    });

    setSavingContact(false);

    if (!res.success) {
      setError(res.error);
      return;
    }

    setPublicEmail(res.contact.publicEmail || "");
    setPublicPhone(res.contact.publicPhone || "");
    setShowPublicContact(res.contact.showPublicContact);
    setSuccess("تم حفظ إعدادات التواصل الإضافية بنجاح.");
  };

  const detectedPreviewPlatform = useMemo(() => {
    if (!linkUrl.trim().startsWith("https://")) return null;
    return detectLinkPlatform(linkUrl.trim());
  }, [linkUrl]);

  const activeMeta = ENTRY_TYPE_META[entryType];
  const isLinksLimitReached = links.length >= MAX_PROFILE_LINKS;

  const renderEntryTab = (
    type: ProfileEntryTypeValue,
    items: ProfileEntryDTO[]
  ) => {
    const meta = ENTRY_TYPE_META[type];
    return (
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#0F172A]">
              {meta.sectionTitle}
            </h3>
            <p className="text-xs text-[#475569] mt-0.5">
              تظهر هذه العناصر في قسم «الشهادات والخبرات الإضافية» بالملف العام.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openCreateEntryModal(type)}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>{meta.addLabel}</span>
          </button>
        </div>

        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-7 text-center text-xs text-[#64748B]">
            {meta.emptyText}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {items.map((item) => {
              const dateRange = formatArabicDateRange(
                item.startDate,
                item.endDate,
                item.isCurrent
              );
              const isBusy = busyId === item.id;
              return (
                <article
                  key={item.id}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-[#0F172A] break-words">
                          {item.title}
                        </h4>
                        <p className="text-xs font-medium text-[#475569] mt-0.5">
                          {item.organization}
                        </p>
                      </div>
                      {item.badgeOrRank && (
                        <span className="shrink-0 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-2.5 py-0.5 text-[11px] font-bold text-[#0D9488]">
                          {item.badgeOrRank}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#475569]">
                      {dateRange && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-white border border-[#E2E8F0] px-2 py-0.5">
                          <Calendar className="h-3 w-3 text-[#0D9488]" />
                          <span>{dateRange}</span>
                        </span>
                      )}
                      {typeof item.hours === "number" && item.hours > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-white border border-[#E2E8F0] px-2 py-0.5 tabular-nums">
                          <Clock className="h-3 w-3 text-[#0D9488]" />
                          <span>{item.hours} ساعة</span>
                        </span>
                      )}
                      {item.credentialUrl && (
                        <a
                          href={item.credentialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-white border border-[#E2E8F0] px-2 py-0.5 font-semibold text-[#0D9488] hover:border-[#0D9488]"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span>رابط التوثيق</span>
                        </a>
                      )}
                    </div>

                    {item.description && (
                      <p className="text-xs text-[#475569] leading-relaxed line-clamp-2">
                        {item.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openEditEntryModal(item)}
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#0D9488] hover:text-[#0D9488] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>تعديل</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDeleteEntry(item.id)}
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                      <span>حذف</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <section
      dir="rtl"
      className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-7 shadow-xs space-y-5"
    >
      {/* Card Header */}
      <div className="border-b border-[#E2E8F0] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-[#0D9488]" />
            <h2 className="font-bold text-base text-[#0F172A]">
              {title ||
                (scope.kind === "TEAM"
                  ? "إثراء ملف الفريق العام"
                  : "إثراء الملف الشخصي العام")}
            </h2>
          </div>
          <p className="text-xs text-[#475569]">
            {subtitle ||
              "أضف الشهادات الخارجية، الجوائز، الخبرات التطوعية، والروابط الرسمية لتظهر فوراً في صفحتك العامة."}
          </p>
        </div>
        <span className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-3 py-1 text-[11px] font-bold text-[#0D9488] shrink-0">
          تحديث فوري للملف العام
        </span>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {loading ? (
        <div className="py-10 flex items-center justify-center gap-2 text-xs font-semibold text-[#475569]">
          <Loader2 className="h-4 w-4 animate-spin text-[#0D9488]" />
          <span>جارٍ تحميل بيانات الملف الإضافية...</span>
        </div>
      ) : (
        <Tabs defaultValue="certificates" className="w-full">
          <div className="overflow-x-auto pb-1">
            <TabsList className="w-max min-w-full sm:w-auto flex flex-nowrap">
              <TabsTrigger value="certificates" className="cursor-pointer">
                <Award className="h-3.5 w-3.5" />
                <span>الشهادات ({certificates.length})</span>
              </TabsTrigger>
              <TabsTrigger value="competitions" className="cursor-pointer">
                <Trophy className="h-3.5 w-3.5" />
                <span>المسابقات والجوائز ({competitions.length})</span>
              </TabsTrigger>
              <TabsTrigger value="volunteering" className="cursor-pointer">
                <HeartHandshake className="h-3.5 w-3.5" />
                <span>التطوعات والخبرات ({volunteering.length})</span>
              </TabsTrigger>
              <TabsTrigger value="links" className="cursor-pointer">
                <Link2 className="h-3.5 w-3.5" />
                <span>
                  المواقع والروابط ({links.length}/{MAX_PROFILE_LINKS})
                </span>
              </TabsTrigger>
              <TabsTrigger value="contact" className="cursor-pointer">
                <Mail className="h-3.5 w-3.5" />
                <span>التواصل الإضافي</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="certificates">
            {renderEntryTab("CERTIFICATE", certificates)}
          </TabsContent>

          <TabsContent value="competitions">
            {renderEntryTab("COMPETITION", competitions)}
          </TabsContent>

          <TabsContent value="volunteering">
            {renderEntryTab("VOLUNTEERING", volunteering)}
          </TabsContent>

          <TabsContent value="links">
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-[#0F172A]">
                      المواقع والروابط الرسمية
                    </h3>
                    <span
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 text-[11px] font-bold tabular-nums",
                        isLinksLimitReached
                          ? "bg-amber-50 border-amber-200 text-amber-800"
                          : "bg-[#F0FDFA] border-[#CCFBF1] text-[#0D9488]"
                      )}
                    >
                      {links.length} / {MAX_PROFILE_LINKS}
                    </span>
                  </div>
                  <p className="text-xs text-[#475569]">
                    أضف حتى 7 روابط آمنة تبدأ بـ https:// مع التعرّف التلقائي على
                    المنصة.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isLinksLimitReached}
                  onClick={openCreateLinkModal}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>إضافة رابط</span>
                </button>
              </div>

              {isLinksLimitReached && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800">
                  وصلت إلى الحد الأقصى (7 / 7 روابط). احذف رابطاً حالياً لإضافة
                  رابط جديد.
                </div>
              )}

              {links.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-7 text-center text-xs text-[#64748B]">
                  لم تتم إضافة روابط خارجية بعد. يمكنك إضافة حتى 7 روابط رسمية.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {links.map((link) => {
                    const isBusy = busyId === link.id;
                    return (
                      <div
                        key={link.id}
                        className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-10 w-10 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center text-[#0D9488] shrink-0">
                            <PlatformIcon platform={link.platform} className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-bold text-[#0F172A]">
                                {link.label}
                              </span>
                              <span className="rounded-full bg-white border border-[#E2E8F0] px-2 py-0.5 text-[10px] font-semibold text-[#475569]">
                                {getPlatformLabelAr(link.platform)}
                              </span>
                            </div>
                            <a
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              dir="ltr"
                              className="text-[11px] text-[#0D9488] hover:underline block truncate max-w-xs sm:max-w-md mt-0.5"
                            >
                              {link.url}
                            </a>
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openEditLinkModal(link)}
                            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#0D9488] hover:text-[#0D9488] transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>تعديل</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteLink(link.id)}
                            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {isBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                            <span>حذف</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="contact">
            <form onSubmit={handleSaveContact} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                    البريد الإلكتروني العام للتواصل (اختياري)
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 start-0 ps-3 flex items-center pointer-events-none text-[#64748B]">
                      <Mail className="h-4 w-4" />
                    </div>
                    <input
                      type="email"
                      dir="ltr"
                      value={publicEmail}
                      onChange={(e) => setPublicEmail(e.target.value)}
                      placeholder="contact@example.org"
                      className="w-full min-h-[44px] ps-9 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                    رقم الهاتف العام للتواصل (اختياري)
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 start-0 ps-3 flex items-center pointer-events-none text-[#64748B]">
                      <Phone className="h-4 w-4" />
                    </div>
                    <input
                      type="tel"
                      dir="ltr"
                      value={publicPhone}
                      onChange={(e) => setPublicPhone(e.target.value)}
                      placeholder="+966 5X XXX XXXX"
                      className="w-full min-h-[44px] ps-9 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-[#0F172A]">
                    إظهار بيانات التواصل الإضافي في الملف العام
                  </p>
                  <p className="text-[11px] text-[#475569]">
                    تبقى هذه البيانات مخفية تماماً عن الزوار ما لم تفعّل هذا الخيار.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={showPublicContact}
                  onClick={() => setShowPublicContact((prev) => !prev)}
                  className={cn(
                    "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]",
                    showPublicContact ? "bg-[#0D9488]" : "bg-[#CBD5E1]"
                  )}
                >
                  <span
                    className={cn(
                      "pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform",
                      showPublicContact ? "-translate-x-6" : "-translate-x-1"
                    )}
                  />
                </button>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingContact}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {savingContact ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>جارٍ الحفظ...</span>
                    </>
                  ) : (
                    <span>حفظ بيانات التواصل</span>
                  )}
                </button>
              </div>
            </form>
          </TabsContent>
        </Tabs>
      )}

      {/* Entry Add / Edit Modal (Bottom Sheet on Mobile, Dialog on Tablet/Desktop) */}
      <DialogPrimitive.Root
        open={entryModalOpen}
        onOpenChange={(open) => {
          if (!open) setEntryModalOpen(false);
        }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px]" />
          <DialogPrimitive.Content
            dir="rtl"
            className={cn(
              "fixed z-50 flex flex-col bg-white text-[#0F172A] shadow-2xl outline-none border-[#E2E8F0]",
              "inset-x-0 bottom-0 max-h-[90dvh] w-full rounded-t-3xl border-t",
              "sm:inset-auto sm:left-1/2 sm:top-1/2 sm:h-auto sm:max-h-[88vh] sm:w-[calc(100%-2rem)] sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border"
            )}
          >
            <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
              <span className="h-1.5 w-12 rounded-full bg-slate-300" />
            </div>

            <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4">
              <DialogPrimitive.Title className="text-sm sm:text-base font-bold text-[#0F172A]">
                {editingEntry ? activeMeta.editLabel : activeMeta.addLabel}
              </DialogPrimitive.Title>
              <DialogPrimitive.Close
                type="button"
                aria-label="إغلاق"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </DialogPrimitive.Close>
            </div>

            <form
              onSubmit={handleSaveEntry}
              className="flex-1 overflow-y-auto px-5 py-4 space-y-4"
            >
              {entryModalError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                  <span>{entryModalError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  {activeMeta.titleLabel}
                </label>
                <input
                  type="text"
                  required
                  value={entryTitle}
                  onChange={(e) => setEntryTitle(e.target.value)}
                  placeholder={activeMeta.titlePlaceholder}
                  className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  {activeMeta.organizationLabel}
                </label>
                <input
                  type="text"
                  required
                  value={entryOrganization}
                  onChange={(e) => setEntryOrganization(e.target.value)}
                  placeholder={activeMeta.organizationPlaceholder}
                  className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                    {activeMeta.badgeLabel}
                  </label>
                  <input
                    type="text"
                    value={entryBadge}
                    onChange={(e) => setEntryBadge(e.target.value)}
                    placeholder={activeMeta.badgePlaceholder}
                    className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                    عدد الساعات (اختياري)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    step={1}
                    dir="ltr"
                    value={entryHours}
                    onChange={(e) => setEntryHours(e.target.value)}
                    placeholder="20"
                    className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                    تاريخ البداية أو الإصدار
                  </label>
                  <input
                    type="date"
                    dir="ltr"
                    value={entryStartDate}
                    onChange={(e) => setEntryStartDate(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                    تاريخ الانتهاء
                  </label>
                  <input
                    type="date"
                    dir="ltr"
                    disabled={entryIsCurrent}
                    value={entryIsCurrent ? "" : entryEndDate}
                    onChange={(e) => setEntryEndDate(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488] disabled:bg-[#F8FAFC] disabled:text-[#94A3B8]"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#0F172A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={entryIsCurrent}
                  onChange={(e) => setEntryIsCurrent(e.target.checked)}
                  className="h-4 w-4 rounded border-[#CBD5E1] text-[#0D9488] focus:ring-[#0D9488]"
                />
                <span>مستمر في هذا النشاط حتى الآن</span>
              </label>

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  {activeMeta.credentialLabel}
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={entryCredentialUrl}
                  onChange={(e) => setEntryCredentialUrl(e.target.value)}
                  placeholder={activeMeta.credentialPlaceholder}
                  className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  وصف مختصر أو أبرز المخرجات (اختياري)
                </label>
                <textarea
                  rows={3}
                  value={entryDescription}
                  onChange={(e) => setEntryDescription(e.target.value)}
                  placeholder="أضف تفاصيل مختصرة حول الإنجاز أو المهام المنجزة..."
                  className="w-full rounded-xl border border-[#E2E8F0] bg-white p-3 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setEntryModalOpen(false)}
                  className="min-h-[42px] rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#475569] hover:bg-[#F8FAFC] cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={savingEntry}
                  className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] px-5 py-2 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {savingEntry ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>جارٍ الحفظ...</span>
                    </>
                  ) : (
                    <span>{editingEntry ? "حفظ التعديلات" : "حفظ وإضافة"}</span>
                  )}
                </button>
              </div>
            </form>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      {/* Link Add / Edit Modal (Bottom Sheet on Mobile, Dialog on Tablet/Desktop) */}
      <DialogPrimitive.Root
        open={linkModalOpen}
        onOpenChange={(open) => {
          if (!open) setLinkModalOpen(false);
        }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px]" />
          <DialogPrimitive.Content
            dir="rtl"
            className={cn(
              "fixed z-50 flex flex-col bg-white text-[#0F172A] shadow-2xl outline-none border-[#E2E8F0]",
              "inset-x-0 bottom-0 max-h-[85dvh] w-full rounded-t-3xl border-t",
              "sm:inset-auto sm:left-1/2 sm:top-1/2 sm:h-auto sm:max-h-[85vh] sm:w-[calc(100%-2rem)] sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border"
            )}
          >
            <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
              <span className="h-1.5 w-12 rounded-full bg-slate-300" />
            </div>

            <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4">
              <DialogPrimitive.Title className="text-sm sm:text-base font-bold text-[#0F172A]">
                {editingLink ? "تعديل الرابط" : "إضافة رابط رسمي"}
              </DialogPrimitive.Title>
              <DialogPrimitive.Close
                type="button"
                aria-label="إغلاق"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </DialogPrimitive.Close>
            </div>

            <form onSubmit={handleSaveLink} className="px-5 py-4 space-y-4">
              {linkModalError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                  <span>{linkModalError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  عنوان الرابط *
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={linkLabel}
                  onChange={(e) => setLinkLabel(e.target.value)}
                  placeholder="مثال: حساب لينكدإن / الموقع الرسمي"
                  className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  الرابط الآمن (https://) *
                </label>
                <input
                  type="url"
                  required
                  dir="ltr"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://linkedin.com/in/username"
                  className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
                {detectedPreviewPlatform && (
                  <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-2.5 py-1 text-[11px] font-semibold text-[#0D9488]">
                    <PlatformIcon
                      platform={detectedPreviewPlatform}
                      className="h-3.5 w-3.5"
                    />
                    <span>
                      تم التعرّف تلقائياً: {getPlatformLabelAr(detectedPreviewPlatform)}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setLinkModalOpen(false)}
                  className="min-h-[42px] rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#475569] hover:bg-[#F8FAFC] cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={savingLink}
                  className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] px-5 py-2 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {savingLink ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>جارٍ الحفظ...</span>
                    </>
                  ) : (
                    <span>{editingLink ? "حفظ التعديل" : "إضافة الرابط"}</span>
                  )}
                </button>
              </div>
            </form>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </section>
  );
}
