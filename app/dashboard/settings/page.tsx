"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { signIn, useSession } from "next-auth/react";
import {
  Settings,
  Building2,
  Image as ImageIcon,
  PenTool,
  CheckCircle2,
  AlertCircle,
  Save,
  Globe,
  Award,
  User as UserIcon,
  Camera,
  Trash2,
  Mail,
  Hash,
  Loader2,
  Link2,
  Unlink,
} from "lucide-react";
import {
  getWorkspaceContext,
  getTeamById,
  updateTeamSettings,
} from "@/lib/actions/teams";
import {
  getCurrentUserProfile,
  prepareGoogleAccountLink,
  unlinkGoogleAccount,
  updateGoogleSyncPreferences,
  updateUserProfile,
} from "@/lib/actions/users";
import { uploadMediaFile, type MediaUploadFolder } from "@/lib/upload-client";
import { ProfileShowcaseEditor } from "@/components/profile/profile-showcase-editor";
import { isAdminTeamRole } from "@/lib/team-permissions";

const PRESET_COLORS = [
  { name: "تيل تنفيذي", hex: "#0D9488" },
  { name: "كحلي داكن", hex: "#1E293B" },
  { name: "أزرق محيطي", hex: "#2563EB" },
  { name: "أخضر زمردي", hex: "#059669" },
  { name: "بنفسجي ملكي", hex: "#7C3AED" },
  { name: "كهرماني دافئ", hex: "#D97706" },
];

export default function SettingsPage() {
  const { data: session, update: updateSession } = useSession();
  const [activeTab, setActiveTab] = useState<"profile" | "team">("profile");

  const isTeamAdmin =
    session?.user?.globalRole === "MASTER_ADMIN" ||
    isAdminTeamRole(session?.user?.activeTeamRole);

  // Personal Profile State
  const [userData, setUserData] = useState<any>(null);
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [userAvatarUrl, setUserAvatarUrl] = useState<string>("");
  const [userHeadline, setUserHeadline] = useState("");
  const [userBio, setUserBio] = useState("");
  const [userSaving, setUserSaving] = useState(false);
  const [userError, setUserError] = useState<string | null>(null);
  const [userSuccess, setUserSuccess] = useState<string | null>(null);

  // Google OAuth & Selective Sync State
  const [googleId, setGoogleId] = useState<string | null>(null);
  const [googleEmail, setGoogleEmail] = useState<string | null>(null);
  const [googleAvatarUrl, setGoogleAvatarUrl] = useState<string | null>(null);
  const [useGoogleAvatar, setUseGoogleAvatar] = useState(false);
  const [showGoogleEmail, setShowGoogleEmail] = useState(false);
  const [hasPassword, setHasPassword] = useState(true);
  const [isGoogleOAuthEnabled, setIsGoogleOAuthEnabled] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleNotice, setGoogleNotice] = useState<string | null>(null);
  const [googleError, setGoogleError] = useState<string | null>(null);

  // Team Workspace State (Admin Only)
  const [team, setTeam] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [teamSaving, setTeamSaving] = useState(false);
  const [teamError, setTeamError] = useState<string | null>(null);
  const [teamSuccess, setTeamSuccess] = useState<string | null>(null);

  const [teamName, setTeamName] = useState("");
  const [teamSlug, setTeamSlug] = useState("");
  const [teamDescription, setTeamDescription] = useState("");
  const [teamWebsite, setTeamWebsite] = useState("");
  const [teamDriveFolderUrl, setTeamDriveFolderUrl] = useState("");
  const [teamLogoUrl, setTeamLogoUrl] = useState<string>("");
  const [teamSignatureUrl, setTeamSignatureUrl] = useState<string>("");
  const [brandColor, setBrandColor] = useState<string>("#0D9488");
  const [pointsPerHour, setPointsPerHour] = useState<number>(100);
  const [onTimeBonusPercent, setOnTimeBonusPercent] = useState<number>(25);

  // Upload progress state
  const [uploadingField, setUploadingField] = useState<
    "avatar" | "logo" | "signature" | null
  >(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const profileRes = await getCurrentUserProfile();
      if (profileRes.success && profileRes.data) {
        setUserData(profileRes.data);
        setUserName(profileRes.data.name || "");
        setUserEmail(profileRes.data.email || "");
        setUserAvatarUrl(profileRes.data.avatarUrl || "");
        setUserHeadline(profileRes.data.headline || "");
        setUserBio(profileRes.data.bio || "");
        setGoogleId(profileRes.data.googleId || null);
        setGoogleEmail(profileRes.data.googleEmail || null);
        setGoogleAvatarUrl(profileRes.data.googleAvatarUrl || null);
        setUseGoogleAvatar(Boolean(profileRes.data.useGoogleAvatar));
        setShowGoogleEmail(Boolean(profileRes.data.showGoogleEmail));
        setHasPassword(Boolean(profileRes.data.hasPassword));
        setIsGoogleOAuthEnabled(Boolean(profileRes.data.isGoogleOAuthEnabled));
      }

      let teamId = session?.user?.activeTeamId ?? undefined;
      if (!teamId) {
        const contextRes = await getWorkspaceContext();
        teamId = contextRes.success ? contextRes.data?.team?.id : undefined;
      }

      if (teamId) {
        const res = await getTeamById(teamId);
        if (res.success && res.data) {
          setTeam(res.data);
          setTeamName(res.data.name || "");
          setTeamSlug(res.data.slug || "");
          setTeamDescription(res.data.description || "");
          setTeamWebsite(res.data.website || "");
          setTeamDriveFolderUrl(res.data.driveFolderUrl || "");
          setTeamLogoUrl(res.data.logoUrl || "");
          setTeamSignatureUrl(res.data.signatureUrl || "");
          setBrandColor(res.data.brandColor || "#0D9488");
          setPointsPerHour(res.data.pointsPerHour ?? 100);
          setOnTimeBonusPercent(res.data.onTimeBonusPercent ?? 25);
        }
      }
    } catch (err) {
      console.error("[Settings loadData Error]", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("googleLinked") === "1") {
        setGoogleNotice("تم ربط حساب Google بحسابك بنجاح.");
      } else if (params.get("googleError") === "already_linked") {
        setGoogleError("حساب Google المحدد مرتبط بالفعل بحساب مستخدم آخر.");
      }
    }
  }, [session?.user?.activeTeamId]);

  const handleConnectGoogle = async () => {
    setGoogleError(null);
    setGoogleNotice(null);
    setGoogleBusy(true);
    try {
      const prep = await prepareGoogleAccountLink();
      if (!prep.success) {
        setGoogleError(prep.error || "تعذر بدء ربط حساب Google.");
        setGoogleBusy(false);
        return;
      }
      await signIn("google", {
        callbackUrl: "/dashboard/settings?googleLinked=1",
      });
    } catch (err: any) {
      setGoogleError(err?.message || "حدث خطأ أثناء التحويل إلى Google.");
      setGoogleBusy(false);
    }
  };

  const handleToggleGooglePreference = async (
    field: "useGoogleAvatar" | "showGoogleEmail",
    nextValue: boolean
  ) => {
    const nextAvatarPref =
      field === "useGoogleAvatar" ? nextValue : useGoogleAvatar;
    const nextEmailPref =
      field === "showGoogleEmail" ? nextValue : showGoogleEmail;

    setGoogleError(null);
    setGoogleNotice(null);
    setGoogleBusy(true);
    try {
      const res = await updateGoogleSyncPreferences({
        useGoogleAvatar: nextAvatarPref,
        showGoogleEmail: nextEmailPref,
      });
      if (!res.success || !res.data) {
        setGoogleError(res.error || "تعذر تحديث إعدادات المزامنة.");
      } else {
        setUseGoogleAvatar(res.data.useGoogleAvatar);
        setShowGoogleEmail(res.data.showGoogleEmail);
        if (res.data.useGoogleAvatar && res.data.avatarUrl) {
          setUserAvatarUrl(res.data.avatarUrl);
        }
        setGoogleNotice("تم تحديث تفضيلات مزامنة Google بنجاح.");
      }
    } catch (err: any) {
      setGoogleError(err?.message || "حدث خطأ أثناء حفظ تفضيلات Google.");
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleUnlinkGoogle = async () => {
    setGoogleError(null);
    setGoogleNotice(null);
    setGoogleBusy(true);
    try {
      const res = await unlinkGoogleAccount();
      if (!res.success) {
        setGoogleError(res.error || "تعذر فصل حساب Google.");
      } else {
        setGoogleId(null);
        setGoogleEmail(null);
        setGoogleAvatarUrl(null);
        setUseGoogleAvatar(false);
        setShowGoogleEmail(false);
        setGoogleNotice("تم فصل حساب Google عن حسابك بنجاح.");
      }
    } catch (err: any) {
      setGoogleError(err?.message || "حدث خطأ أثناء فصل حساب Google.");
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleServerMediaUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    folder: MediaUploadFolder,
    field: "avatar" | "logo" | "signature",
    setter: (val: string) => void,
    setErrorMsg: (val: string | null) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    setUploadingField(field);
    try {
      const uploadedUrl = await uploadMediaFile(file, folder);
      setter(uploadedUrl);
    } catch (err: any) {
      setErrorMsg(err?.message || "حدث خطأ أثناء رفع الصورة.");
    } finally {
      setUploadingField(null);
      e.target.value = "";
    }
  };

  const handleSaveUserProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userData?.id) return;
    setUserError(null);
    setUserSuccess(null);
    setUserSaving(true);

    try {
      const detailsRes = await updateUserProfile(userData.id, {
        name: userName.trim(),
        email: userEmail.trim(),
        headline: userHeadline.trim(),
        bio: userBio.trim(),
        avatarUrl: userAvatarUrl || null,
      });

      if (!detailsRes.success) {
        setUserError(detailsRes.error || "تعذر تحديث البيانات الشخصية.");
      } else {
        setUserSuccess("تم حفظ بيانات وصورة الملف الشخصي بنجاح.");
        if (updateSession) {
          await updateSession();
        }
      }
    } catch (err: any) {
      setUserError(
        err?.message || "حدث خطأ غير متوقع أثناء حفظ الملف الشخصي."
      );
    } finally {
      setUserSaving(false);
    }
  };

  const handleSaveTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!team?.id) return;
    setTeamError(null);
    setTeamSuccess(null);
    setTeamSaving(true);

    try {
      const res = await updateTeamSettings(team.id, {
        name: teamName.trim(),
        slug: teamSlug.trim(),
        description: teamDescription.trim(),
        website: teamWebsite.trim(),
        driveFolderUrl: teamDriveFolderUrl.trim() || null,
        logoUrl: teamLogoUrl || null,
        signatureUrl: teamSignatureUrl || null,
        brandColor,
        pointsPerHour: Number(pointsPerHour) || 100,
        onTimeBonusPercent: Math.max(0, Number(onTimeBonusPercent) || 0),
      });

      if (!res.success) {
        setTeamError(res.error || "تعذر حفظ إعدادات الفريق.");
      } else {
        setTeamSuccess("تم حفظ هوية وشعار وبيانات الفريق بنجاح.");
        setTeam(res.data);
      }
    } catch (err: any) {
      setTeamError(err?.message || "حدث خطأ غير متوقع أثناء حفظ إعدادات الفريق.");
    } finally {
      setTeamSaving(false);
    }
  };

  if (loading) {
    return (
      <div
        className="py-20 text-center text-sm text-[#475569] animate-pulse"
        dir="rtl"
      >
        جارٍ تحميل الإعدادات...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl" dir="rtl">
      {/* Header */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A] flex items-center gap-2.5">
          <Settings className="h-6 w-6 text-[#0D9488]" />
          <span>سجلّي وإعدادات الهوية</span>
        </h1>
        <p className="text-xs sm:text-sm text-[#475569] mt-1">
          إدارة بياناتك الشخصية وهوية الفريق وشعاراته المعتمدة بتخزين سحابي
          سريع.
        </p>
      </div>

      {/* Tab Switcher */}
      <div className="flex border-b border-[#E2E8F0] gap-4">
        <button
          type="button"
          onClick={() => setActiveTab("profile")}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
            activeTab === "profile"
              ? "border-[#0D9488] text-[#0D9488]"
              : "border-transparent text-[#475569] hover:text-[#0F172A]"
          }`}
        >
          <UserIcon className="h-4 w-4" />
          <span>الملف الشخصي</span>
        </button>

        {isTeamAdmin && team && (
          <button
            type="button"
            onClick={() => setActiveTab("team")}
            className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === "team"
                ? "border-[#0D9488] text-[#0D9488]"
                : "border-transparent text-[#475569] hover:text-[#0F172A]"
            }`}
          >
            <Building2 className="h-4 w-4" />
            <span>هوية وإعدادات الفريق</span>
          </button>
        )}
      </div>

      {/* TAB 1: PERSONAL PROFILE */}
      {activeTab === "profile" && (
        <div className="space-y-6">
        <form onSubmit={handleSaveUserProfile} className="space-y-6">
          {userError && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 flex items-center gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>{userError}</span>
            </div>
          )}

          {userSuccess && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700 flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{userSuccess}</span>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-7 shadow-xs space-y-6">
            <div className="border-b border-[#E2E8F0] pb-3 flex items-center gap-2">
              <Camera className="h-5 w-5 text-[#0D9488]" />
              <h2 className="font-bold text-base text-[#0F172A]">
                الصورة الشخصية
              </h2>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-6 p-4 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC]">
              {userAvatarUrl ? (
                <div className="relative">
                  <img
                    src={userAvatarUrl}
                    alt={userName || "الصورة الشخصية"}
                    className="h-24 w-24 rounded-full object-cover ring-4 ring-[#CCFBF1] shadow-sm bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setUserAvatarUrl("")}
                    className="absolute -top-1 -end-1 p-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-full shadow-md transition-colors cursor-pointer"
                    title="حذف الصورة"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="h-24 w-24 rounded-full bg-[#0D9488] text-white flex items-center justify-center font-bold text-2xl shadow-sm">
                  {(userName || "م").trim().substring(0, 1)}
                </div>
              )}

              <div className="space-y-2 flex-1 text-center sm:text-start">
                <label className="block text-xs font-bold text-[#0F172A]">
                  رفع صورة شخصية جديدة
                </label>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    disabled={uploadingField === "avatar"}
                    onChange={(e) =>
                      handleServerMediaUpload(
                        e,
                        "avatars",
                        "avatar",
                        setUserAvatarUrl,
                        setUserError
                      )
                    }
                    className="text-xs text-[#475569] file:ms-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#0D9488] file:text-white hover:file:bg-[#0F766E] cursor-pointer disabled:opacity-50"
                  />
                  {uploadingField === "avatar" && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D9488]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>جارٍ الرفع والضغط...</span>
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#64748B]">
                  الحد الأقصى 2 ميجابايت. تُحوَّل الصورة تلقائياً إلى صيغة عالية
                  الكفاءة وتُحفظ عبر رابط مباشر.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#E2E8F0]">
              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  الاسم الكامل *
                </label>
                <input
                  type="text"
                  required
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  البريد الإلكتروني *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 start-0 ps-3 flex items-center pointer-events-none text-[#64748B]">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={userEmail}
                    onChange={(e) => setUserEmail(e.target.value)}
                    className="w-full min-h-[42px] ps-9 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  المسمى أو الصفة المهنية
                </label>
                <input
                  type="text"
                  value={userHeadline}
                  onChange={(e) => setUserHeadline(e.target.value)}
                  placeholder="مثال: منسق إغاثي ميداني / باحث في النظم البيئية"
                  className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  النبذة الشخصية
                </label>
                <textarea
                  rows={3}
                  value={userBio}
                  onChange={(e) => setUserBio(e.target.value)}
                  placeholder="اكتب نبذة مختصرة عن خلفيتك وخبراتك التطوعية..."
                  className="w-full rounded-xl border border-[#E2E8F0] bg-white p-3 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>
            </div>
          </div>

          {/* Configurable XP & Points Rules */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-7 shadow-xs space-y-5">
            <div className="border-b border-[#E2E8F0] pb-3 flex items-center gap-2">
              <Award className="h-5 w-5 text-[#0D9488]" />
              <div>
                <h2 className="font-bold text-base text-[#0F172A]">
                  نظام النقاط والتحفيز (XP)
                </h2>
                <p className="text-xs text-[#475569] mt-0.5">
                  تحديد وزن النقاط لكل ساعة معتمدة ونسبة المكافأة للالتزام
                  بالموعد النهائي للمهام.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="team-points-per-hour"
                  className="block text-xs font-bold text-[#0F172A] mb-1.5"
                >
                  النقاط لكل ساعة معتمدة
                </label>
                <input
                  id="team-points-per-hour"
                  type="number"
                  min={10}
                  max={10000}
                  step={5}
                  dir="ltr"
                  value={pointsPerHour}
                  onChange={(e) =>
                    setPointsPerHour(Math.max(10, Number(e.target.value) || 10))
                  }
                  className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
                <span className="text-[11px] text-[#64748B] mt-1 block">
                  الافتراضي: 100 نقطة لكل ساعة معتمدة.
                </span>
              </div>

              <div>
                <label
                  htmlFor="team-ontime-bonus"
                  className="block text-xs font-bold text-[#0F172A] mb-1.5"
                >
                  نسبة مكافأة التسليم قبل الموعد (%)
                </label>
                <input
                  id="team-ontime-bonus"
                  type="number"
                  min={0}
                  max={200}
                  step={5}
                  dir="ltr"
                  value={onTimeBonusPercent}
                  onChange={(e) =>
                    setOnTimeBonusPercent(
                      Math.min(200, Math.max(0, Number(e.target.value) || 0))
                    )
                  }
                  className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
                <span className="text-[11px] text-[#64748B] mt-1 block">
                  الافتراضي: 25% زيادة إضافية عند التسليم في الموعد.
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs text-[#475569] leading-relaxed">
              <span className="font-bold text-[#0F172A]">معاينة الاحتساب: </span>
              <span>
                مهمة من ساعتين تُسلَّم في موعدها تمنح{" "}
                <strong className="text-[#0D9488] tabular-nums">
                  {Math.round(2 * pointsPerHour * (1 + onTimeBonusPercent / 100))}{" "}
                  نقطة
                </strong>
                ، ويُضاف{" "}
                <strong className="text-[#0F172A] tabular-nums">
                  +20 نقطة
                </strong>{" "}
                تلقائياً للمهام المفتوحة.
              </span>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={userSaving || uploadingField !== null}
              className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0D9488] text-white text-xs font-bold hover:bg-[#0F766E] transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>
                {userSaving ? "جارٍ الحفظ..." : "حفظ بيانات الملف الشخصي"}
              </span>
            </button>
          </div>

          {/* Google Account Linking & Selective Sync Section */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-7 shadow-xs space-y-5">
            <div className="border-b border-[#E2E8F0] pb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Link2 className="h-5 w-5 text-[#0D9488]" />
                <div>
                  <h2 className="font-bold text-base text-[#0F172A]">
                    ربط حساب Google والمزامنة
                  </h2>
                  <p className="text-xs text-[#475569] mt-0.5">
                    اربط حساب Google لتسجيل الدخول السريع مع التحكم الكامل في مزامنة الصورة وبريد التواصل.
                  </p>
                </div>
              </div>

              {googleId ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  <span>مرتبط بحساب Google</span>
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-1 text-xs font-semibold text-[#475569]">
                  غير مرتبط
                </span>
              )}
            </div>

            {googleError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                <span>{googleError}</span>
              </div>
            )}

            {googleNotice && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{googleNotice}</span>
              </div>
            )}

            {googleId ? (
              <div className="space-y-4">
                {/* Linked Identity Summary */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <div className="flex items-center gap-3 min-w-0">
                    {googleAvatarUrl ? (
                      <img
                        src={googleAvatarUrl}
                        alt={googleEmail || "صورة Google"}
                        className="h-11 w-11 rounded-full object-cover border border-[#E2E8F0] bg-white shrink-0"
                      />
                    ) : (
                      <div className="h-11 w-11 rounded-full bg-[#0D9488] text-white flex items-center justify-center font-bold text-sm shrink-0">
                        G
                      </div>
                    )}
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-[#0F172A] block">
                        البريد المرتبط في Google
                      </span>
                      <span
                        dir="ltr"
                        className="text-xs font-medium text-[#475569] truncate block"
                      >
                        {googleEmail || "حساب Google مرتبط"}
                      </span>
                    </div>
                  </div>

                  {hasPassword && (
                    <button
                      type="button"
                      disabled={googleBusy}
                      onClick={handleUnlinkGoogle}
                      className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors disabled:opacity-50 cursor-pointer shrink-0"
                    >
                      <Unlink className="h-3.5 w-3.5" />
                      <span>فصل حساب Google</span>
                    </button>
                  )}
                </div>

                {/* Selective Sync Toggle 1: Google Avatar */}
                <div className="flex items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white p-4">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-[#0F172A] block">
                      استخدام صورة حساب Google تلقائياً
                    </span>
                    <span className="text-[11px] text-[#475569] block">
                      عند التفعيل، يتم تحديث صورتك الشخصية تلقائياً بصورة حساب Google عند تسجيل الدخول أو الحفظ.
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={useGoogleAvatar}
                    aria-label="استخدام صورة حساب Google تلقائياً"
                    disabled={googleBusy}
                    onClick={() =>
                      handleToggleGooglePreference(
                        "useGoogleAvatar",
                        !useGoogleAvatar
                      )
                    }
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-[#0D9488] disabled:opacity-50 ${
                      useGoogleAvatar ? "bg-[#0D9488]" : "bg-slate-300"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                        useGoogleAvatar ? "-translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                {/* Selective Sync Toggle 2: Google Contact Email */}
                <div className="flex items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white p-4">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-[#0F172A] block">
                      عرض إيميل Google كإيميل تواصل
                    </span>
                    <span className="text-[11px] text-[#475569] block">
                      يُظهر بريد Google المرتبط في صفحة جواز الأثر العام الخاصة بك لتسهيل تواصل الفرق معك.
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={showGoogleEmail}
                    aria-label="عرض إيميل Google كإيميل تواصل"
                    disabled={googleBusy}
                    onClick={() =>
                      handleToggleGooglePreference(
                        "showGoogleEmail",
                        !showGoogleEmail
                      )
                    }
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-[#0D9488] disabled:opacity-50 ${
                      showGoogleEmail ? "bg-[#0D9488]" : "bg-slate-300"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                        showGoogleEmail ? "-translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4">
                <p className="text-xs text-[#475569] leading-relaxed">
                  {isGoogleOAuthEnabled
                    ? "يمكنك ربط حساب Google بحسابك الحالي لتسجيل الدخول بنقرة واحدة دون التأثير على صورتك الشخصية الحالية إلا باختيارك."
                    : "خدمة الربط مع Google غير مفعلة على هذا الخادم بعد. أضف بيانات اعتماد Google OAuth في إعدادات البيئة لتفعيلها."}
                </p>

                {isGoogleOAuthEnabled && (
                  <button
                    type="button"
                    disabled={googleBusy}
                    onClick={handleConnectGoogle}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#0F172A] shadow-xs hover:border-[#0D9488] hover:text-[#0D9488] transition-colors disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    {googleBusy ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin text-[#0D9488]" />
                        <span>جارٍ الربط...</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="h-4 w-4 text-[#0D9488]" />
                        <span>ربط حساب Google</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            )}
          </div>
        </form>
        <ProfileShowcaseEditor
          scope={{ kind: "USER" }}
          title="إثراء الملف الشخصي العام"
          subtitle="أضف شهاداتك الخارجية، مسابقاتك، خبراتك التطوعية، وروابطك الرسمية (حتى 7 روابط) مع خيار إظهار بيانات التواصل."
        />
        </div>
      )}

      {/* TAB 2: TEAM SETTINGS */}
      {isTeamAdmin && activeTab === "team" && team && (
        <div className="space-y-6">
        <form onSubmit={handleSaveTeam} className="space-y-6">
          {teamError && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 flex items-center gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>{teamError}</span>
            </div>
          )}

          {teamSuccess && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700 flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{teamSuccess}</span>
            </div>
          )}

          {/* Core Team Info */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-7 shadow-xs space-y-5">
            <div className="border-b border-[#E2E8F0] pb-3 flex items-center gap-2">
              <Building2 className="h-5 w-5 text-[#0D9488]" />
              <h2 className="font-bold text-base text-[#0F172A]">
                بيانات مساحة عمل الفريق
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  اسم الفريق أو المنظمة *
                </label>
                <input
                  type="text"
                  required
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  المعرف الفريد لرابط الفريق *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 start-0 ps-3 flex items-center pointer-events-none text-[#64748B]">
                    <Hash className="h-3.5 w-3.5" />
                  </div>
                  <input
                    type="text"
                    required
                    value={teamSlug}
                    onChange={(e) => setTeamSlug(e.target.value)}
                    placeholder="voluntheus-team"
                    className="w-full min-h-[42px] ps-9 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  الموقع الرسمي
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 start-0 ps-3 flex items-center pointer-events-none text-[#64748B]">
                    <Globe className="h-4 w-4" />
                  </div>
                  <input
                    type="url"
                    dir="ltr"
                    value={teamWebsite}
                    onChange={(e) => setTeamWebsite(e.target.value)}
                    placeholder="https://example.org"
                    className="w-full min-h-[42px] ps-9 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  رابط مجلد الفريق السحابي (Google Drive / MEGA)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 start-0 ps-3 flex items-center pointer-events-none text-[#64748B]">
                    <Link2 className="h-4 w-4" />
                  </div>
                  <input
                    type="url"
                    dir="ltr"
                    value={teamDriveFolderUrl}
                    onChange={(e) => setTeamDriveFolderUrl(e.target.value)}
                    placeholder="https://drive.google.com/drive/folders/..."
                    className="w-full min-h-[42px] ps-9 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                  />
                </div>
                <p className="text-[11px] text-[#64748B] mt-1">
                  يظهر هذا المجلد كزر سريع للمتطوعين لرفع الملفات الثقيلة عند
                  تسليم مهامهم.
                </p>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  الوصف التعريفي العام ورسالة الفريق
                </label>
                <textarea
                  rows={3}
                  value={teamDescription}
                  onChange={(e) => setTeamDescription(e.target.value)}
                  placeholder="صف رسالة الفريق وأهدافه ومجالات مبادراته..."
                  className="w-full rounded-xl border border-[#E2E8F0] bg-white p-3 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>
            </div>
          </div>

          {/* Logo, Signature & Brand Color */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-7 shadow-xs space-y-6">
            <div className="border-b border-[#E2E8F0] pb-3 flex items-center gap-2">
              <Award className="h-5 w-5 text-[#0D9488]" />
              <div>
                <h2 className="font-bold text-base text-[#0F172A]">
                  الهوية البصرية والشعار والتوقيع المعتمد
                </h2>
                <p className="text-xs text-[#475569] mt-0.5">
                  يظهر الشعار والتوقيع في الشهادات وجواز الفريق الرسمي.
                </p>
              </div>
            </div>

            {/* Logo Upload */}
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                شعار الفريق الرسمي
              </label>
              <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC]">
                {teamLogoUrl ? (
                  <div className="relative">
                    <img
                      src={teamLogoUrl}
                      alt="شعار الفريق"
                      className="h-20 w-20 rounded-xl object-contain ring-2 ring-[#E2E8F0] p-1 shrink-0 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setTeamLogoUrl("")}
                      className="absolute -top-1 -end-1 p-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-full shadow-md transition-colors cursor-pointer"
                      title="حذف الشعار"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="h-20 w-20 rounded-xl bg-slate-100 border border-[#E2E8F0] flex items-center justify-center text-[#94A3B8] shrink-0">
                    <ImageIcon className="h-8 w-8" />
                  </div>
                )}

                <div className="space-y-1.5 flex-1 text-center sm:text-start">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      disabled={uploadingField === "logo"}
                      onChange={(e) =>
                        handleServerMediaUpload(
                          e,
                          "logos",
                          "logo",
                          setTeamLogoUrl,
                          setTeamError
                        )
                      }
                      className="text-xs text-[#475569] file:ms-3 file:py-1.5 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#0F172A] file:text-white hover:file:bg-slate-800 cursor-pointer disabled:opacity-50"
                    />
                    {uploadingField === "logo" && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D9488]">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>جارٍ رفع الشعار...</span>
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#64748B]">
                    الحد الأقصى 2 ميجابايت. يُرفع الشعار ويُضغط تلقائياً بأفضل
                    جودة للعرض والطباعة.
                  </p>
                </div>
              </div>
            </div>

            {/* Official Signature Upload */}
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                التوقيع المعتمد لإدارة الفريق
              </label>
              <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC]">
                {teamSignatureUrl ? (
                  <div className="relative">
                    <div className="h-16 w-36 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center p-2 shrink-0">
                      <img
                        src={teamSignatureUrl}
                        alt="التوقيع الرسمي"
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setTeamSignatureUrl("")}
                      className="absolute -top-1 -end-1 p-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-full shadow-md transition-colors cursor-pointer"
                      title="حذف التوقيع"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="h-16 w-36 rounded-xl bg-slate-100 border border-[#E2E8F0] flex items-center justify-center text-[#94A3B8] shrink-0">
                    <PenTool className="h-6 w-6" />
                  </div>
                )}

                <div className="space-y-1.5 flex-1 text-center sm:text-start">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      disabled={uploadingField === "signature"}
                      onChange={(e) =>
                        handleServerMediaUpload(
                          e,
                          "signatures",
                          "signature",
                          setTeamSignatureUrl,
                          setTeamError
                        )
                      }
                      className="text-xs text-[#475569] file:ms-3 file:py-1.5 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#0F172A] file:text-white hover:file:bg-slate-800 cursor-pointer disabled:opacity-50"
                    />
                    {uploadingField === "signature" && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D9488]">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>جارٍ رفع التوقيع...</span>
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#64748B]">
                    يُفضّل رفع توقيع بخلفية شفافة لإدراجه بدقة في شهادات الساعات
                    المعتمدة.
                  </p>
                </div>
              </div>
            </div>

            {/* Brand Accent Color */}
            <div className="space-y-3">
              <label className="block text-xs font-bold text-[#0F172A]">
                لون هوية الفريق
              </label>
              <div className="flex flex-wrap items-center gap-2.5">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setBrandColor(c.hex)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      brandColor.toLowerCase() === c.hex.toLowerCase()
                        ? "ring-2 ring-[#0D9488] border-[#0D9488] bg-[#F0FDFA] text-[#0F766E]"
                        : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span>{c.name}</span>
                  </button>
                ))}

                <div className="flex items-center gap-2 ms-auto">
                  <span className="text-xs text-[#475569]">رمز اللون:</span>
                  <input
                    type="color"
                    value={brandColor}
                    onChange={(e) => setBrandColor(e.target.value)}
                    className="h-8 w-8 rounded cursor-pointer border border-[#E2E8F0]"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={brandColor}
                    onChange={(e) => setBrandColor(e.target.value)}
                    className="w-24 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs uppercase text-center"
                  />
                </div>
              </div>
            </div>

            {/* Certificate Header Preview */}
            <div className="mt-4 p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#0F172A]">
                  معاينة رأس الشهادة وجواز الفريق
                </span>
                <span className="text-[11px] text-[#475569]">
                  محرك اعتمادات فولنثيوس
                </span>
              </div>

              <div
                className="rounded-xl p-4 bg-white shadow-xs border border-[#E2E8F0] border-t-4 flex items-center justify-between gap-4"
                style={{ borderTopColor: brandColor }}
              >
                <div className="flex items-center gap-3">
                  {teamLogoUrl ? (
                    <img
                      src={teamLogoUrl}
                      alt="شعار الفريق"
                      className="h-12 w-12 rounded-lg object-contain p-0.5 bg-white border border-[#E2E8F0]"
                    />
                  ) : (
                    <div
                      className="h-12 w-12 rounded-lg flex items-center justify-center text-white font-bold text-xs p-1"
                      style={{ backgroundColor: brandColor }}
                    >
                      <Image
                        src="/assets/logo.png"
                        alt="شعار فولنثيوس"
                        width={28}
                        height={28}
                        className="h-7 w-7 object-contain"
                      />
                    </div>
                  )}
                  <div>
                    <h4 className="font-bold text-sm text-[#0F172A]">
                      {teamName || "اسم الفريق"}
                    </h4>
                    <p className="text-[11px] text-[#475569]" dir="ltr">
                      /teams/{teamSlug || "team"}
                    </p>
                  </div>
                </div>

                {teamSignatureUrl && (
                  <div className="text-end">
                    <img
                      src={teamSignatureUrl}
                      alt="التوقيع المعتمد"
                      className="h-8 object-contain ms-auto"
                    />
                    <span className="text-[10px] text-[#64748B] block">
                      التوقيع والاعتماد الرسمي
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Configurable XP & Points Rules */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-7 shadow-xs space-y-5">
            <div className="border-b border-[#E2E8F0] pb-3 flex items-center gap-2">
              <Award className="h-5 w-5 text-[#0D9488]" />
              <div>
                <h2 className="font-bold text-base text-[#0F172A]">
                  نظام النقاط والتحفيز (XP)
                </h2>
                <p className="text-xs text-[#475569] mt-0.5">
                  تحديد وزن النقاط لكل ساعة معتمدة ونسبة المكافأة للالتزام
                  بالموعد النهائي للمهام.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="team-points-per-hour"
                  className="block text-xs font-bold text-[#0F172A] mb-1.5"
                >
                  النقاط لكل ساعة معتمدة
                </label>
                <input
                  id="team-points-per-hour"
                  type="number"
                  min={10}
                  max={10000}
                  step={5}
                  dir="ltr"
                  value={pointsPerHour}
                  onChange={(e) =>
                    setPointsPerHour(Math.max(10, Number(e.target.value) || 10))
                  }
                  className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
                <span className="text-[11px] text-[#64748B] mt-1 block">
                  الافتراضي: 100 نقطة لكل ساعة معتمدة.
                </span>
              </div>

              <div>
                <label
                  htmlFor="team-ontime-bonus"
                  className="block text-xs font-bold text-[#0F172A] mb-1.5"
                >
                  نسبة مكافأة التسليم قبل الموعد (%)
                </label>
                <input
                  id="team-ontime-bonus"
                  type="number"
                  min={0}
                  max={200}
                  step={5}
                  dir="ltr"
                  value={onTimeBonusPercent}
                  onChange={(e) =>
                    setOnTimeBonusPercent(
                      Math.min(200, Math.max(0, Number(e.target.value) || 0))
                    )
                  }
                  className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
                <span className="text-[11px] text-[#64748B] mt-1 block">
                  الافتراضي: 25% زيادة إضافية عند التسليم في الموعد.
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs text-[#475569] leading-relaxed">
              <span className="font-bold text-[#0F172A]">معاينة الاحتساب: </span>
              <span>
                مهمة من ساعتين تُسلَّم في موعدها تمنح{" "}
                <strong className="text-[#0D9488] tabular-nums">
                  {Math.round(2 * pointsPerHour * (1 + onTimeBonusPercent / 100))}{" "}
                  نقطة
                </strong>
                ، ويُضاف{" "}
                <strong className="text-[#0F172A] tabular-nums">
                  +20 نقطة
                </strong>{" "}
                تلقائياً للمهام المفتوحة.
              </span>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={teamSaving || uploadingField !== null}
              className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0D9488] text-white text-xs font-bold hover:bg-[#0F766E] transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>
                {teamSaving ? "جارٍ الحفظ..." : "حفظ إعدادات وهوية الفريق"}
              </span>
            </button>
          </div>
        </form>
        <ProfileShowcaseEditor
          key={team.id}
          scope={{ kind: "TEAM", teamId: team.id }}
          title="إثراء ملف الفريق العام"
          subtitle="اعرض إنجازات الفريق، جوائزه، مشاركاته المجتمعية، وروابطه الرسمية (حتى 7 روابط) في صفحته العامة."
        />
        </div>
      )}
    </div>
  );
}
