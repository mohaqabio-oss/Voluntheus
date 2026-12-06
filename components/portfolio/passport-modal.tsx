"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { createPortal } from "react-dom";
import { X, Printer, ShieldCheck, Award, Building2, CheckCircle2, QrCode, Lock, ExternalLink, Calendar, Sparkles, GraduationCap } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

interface PassportModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: {
    id: string;
    name: string | null;
    email: string;
    avatarUrl?: string | null;
    headline?: string | null;
    bio?: string | null;
    skills?: any;
    totalVerifiedHours: number;
    xp?: number;
    badges?: string | null;
    portfolioSlug?: string | null;
    createdAt: string | Date;
    taskSubmissions?: any[];
    activeCertificate?: any;
    memberships?: any[];
  };
}

export function PassportModal({ isOpen, onClose, user }: PassportModalProps) {
  const [mounted, setMounted] = useState(false);
  const [docLanguage, setDocLanguage] = useState<"ar" | "en">("ar");

  useEffect(() => {
    setMounted(true);
    const handleAfterPrint = () => {
      document.body.classList.remove("printing-passport");
    };
    window.addEventListener("afterprint", handleAfterPrint);
    return () => {
      window.removeEventListener("afterprint", handleAfterPrint);
      document.body.classList.remove("printing-passport");
    };
  }, []);

  if (!isOpen) return null;

  const handlePrint = () => {
    document.body.classList.add("printing-passport");
    window.print();
  };

  const isAr = docLanguage === "ar";

  const isAcademic =
    user.memberships?.some((m: any) => m.team?.teamType === "ACADEMIC") ||
    user.taskSubmissions?.some((s: any) => (s.task?.parentInitiative || s.task?.initiative)?.team?.teamType === "ACADEMIC") ||
    false;

  const academicTeam = user.memberships?.find((m: any) => m.team?.teamType === "ACADEMIC")?.team;
  const advisorMember = user.memberships?.find((m: any) => m.academicRole === "ADVISOR");

  const docTitle = isAr
    ? isAcademic
      ? "سجل الأداء الأكاديمي اللاصفي"
      : "جواز التطوع المعتمد"
    : isAcademic
    ? "Academic Performance Transcript & Portfolio"
    : "Official Impact Passport & Verified CV";

  const docSubTitle = isAr
    ? isAcademic
      ? "وثيقة معتمدة للمهام والأنشطة البحثية والطلابية"
      : "وثيقة توثيق الأثر المجتمعي وساعات التطوع المعتمدة"
    : isAcademic
    ? "NON-CURRICULAR RESEARCH & ACADEMIC TRANSCRIPT"
    : "VOLUNTHEUS CIVIC & PROFESSIONAL PORTFOLIO";

  const passportNumber = `${isAcademic ? "APT" : "VLT"}-${(user.portfolioSlug || user.id.slice(-6)).toUpperCase()}`;
  const publicVerifyUrl = `https://voluntheus.pmthiq.online/p/${user.portfolioSlug || user.id}`;
  const certCode = user.activeCertificate?.uniqueVerifyCode || `VLT-PASS-${user.id.slice(-6).toUpperCase()}`;

  // Merge official team affiliations and customTitles
  const affiliations: { id: string; name: string; logoUrl?: string | null; customTitle?: string | null; role?: string }[] = [];
  const seenTeamIds = new Set<string>();

  if (user.memberships && Array.isArray(user.memberships)) {
    user.memberships.forEach((m: any) => {
      if (m.team && !seenTeamIds.has(m.team.id)) {
        seenTeamIds.add(m.team.id);
        affiliations.push({
          id: m.team.id,
          name: m.team.name,
          logoUrl: m.team.logoUrl,
          customTitle: m.customTitle,
          role: m.role,
        });
      }
    });
  }

  if (user.taskSubmissions) {
    user.taskSubmissions.forEach((s) => {
      const t = (s.task?.parentInitiative || s.task?.initiative)?.team;
      if (t && !seenTeamIds.has(t.id)) {
        seenTeamIds.add(t.id);
        affiliations.push({
          id: t.id,
          name: t.name,
          logoUrl: t.logoUrl,
          customTitle: null,
          role: "VOLUNTEER",
        });
      }
    });
  }

  const primaryRole =
    user.memberships?.find((m: any) => m.customTitle)?.customTitle ||
    user.headline ||
    (isAcademic ? "باحث/طالب معتمد" : "Accredited Volunteer Contributor");

  const skills = Array.isArray(user.skills) ? (user.skills as string[]) : [];

  const modalContent = (
    <div
      id="passport-portal-root"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-200 print:p-0 print:bg-white print:static print:block"
    >
      <div className="w-full max-w-3xl rounded-3xl bg-white p-6 md:p-8 shadow-2xl border border-slate-200 text-slate-900 relative max-h-[92vh] overflow-y-auto print:max-w-none print:max-h-none print:shadow-none print:border-none print:p-0 print:overflow-visible">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors print:hidden"
          aria-label="Close passport"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Printable Passport Frame */}
        <div
          id="passport-printable-doc"
          dir={isAr ? "rtl" : "ltr"}
          className="printable-passport-doc rounded-2xl border-4 border-slate-900 p-6 md:p-8 space-y-6 bg-slate-50/40 relative print:bg-white print:border-4 print:p-8 print:w-full print:m-0"
        >
          {/* Header Strip */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b-2 border-slate-900 pb-5">
            <div className="flex items-center gap-3">
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${isAcademic ? "bg-indigo-600 shadow-indigo-600/20" : "bg-orange-500 shadow-orange-500/20"} text-white font-black text-xl shadow-md`}>
                {isAcademic ? <GraduationCap className="h-7 w-7" /> : (
                  <Image
                    src="/assets/logo.png"
                    alt="Voluntheus Logo"
                    width={32}
                    height={32}
                    className="h-8 w-8 object-contain"
                  />
                )}
              </div>
              <div>
                <span className={`text-[10px] font-mono uppercase font-bold tracking-widest ${isAcademic ? "text-indigo-600" : "text-orange-600"} block`}>
                  {docSubTitle}
                </span>
                <h2 className="text-xl md:text-2xl font-black text-slate-950 tracking-tight">
                  {docTitle}
                </h2>
              </div>
            </div>

            <div className="text-right font-mono text-xs">
              <span className="text-slate-400 text-[10px] uppercase block font-semibold">
                {isAcademic ? "TRANSCRIPT ID" : "PASSPORT ID"}
              </span>
              <span className="font-bold text-slate-900 tracking-wider text-sm">{passportNumber}</span>
            </div>
          </div>

          {/* Identity & Core Metrics Block */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-white p-5 rounded-2xl border border-slate-200">
            <div className="flex items-center gap-4 md:col-span-2">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name || "Volunteer"}
                  className="h-20 w-20 rounded-2xl object-cover border-2 border-orange-500 shadow-md bg-white shrink-0"
                />
              ) : (
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-white text-2xl font-bold border-2 border-orange-500 shadow-md">
                  {(user.name || "V").substring(0, 2).toUpperCase()}
                </div>
              )}

              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg md:text-xl font-bold text-slate-900 truncate">
                    {user.name || "Volunteer Contributor"}
                  </h3>
                  <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full font-mono">
                    <ShieldCheck className="h-3 w-3 text-emerald-600" />
                    Verified
                  </span>
                </div>
                <p className="text-xs font-semibold text-orange-600 truncate">
                  {primaryRole}
                </p>
                <p className="text-[11px] text-slate-500 font-mono">
                  Registered: {new Date(user.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "short" })}
                </p>
              </div>
            </div>

            {/* Total Impact & XP Stat Box */}
            <div className="flex flex-col gap-2 justify-center">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-center text-center">
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 font-mono">
                  AUDITED IMPACT HOURS
                </span>
                <span className="text-2xl md:text-3xl font-black text-slate-900 font-mono text-orange-600">
                  {user.totalVerifiedHours.toFixed(1)} <span className="text-xs text-slate-500 font-sans">ساعة</span>
                </span>
                <span className="text-[9px] font-semibold text-emerald-600 font-mono mt-0.5">
                  Permanently Timestamped
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-orange-50/60 border border-orange-200 flex items-center justify-between px-3 text-center">
                <div className="flex items-center gap-1.5 text-xs font-bold text-orange-800">
                  <Sparkles className="w-4 h-4 text-orange-600" />
                  <span>CIVIC XP</span>
                </div>
                <div className="font-mono font-black text-lg text-orange-600">
                  {user.xp ?? 0} <span className="text-xs font-sans">XP</span>
                </div>
              </div>
            </div>
          </div>

          {/* Bio Summary */}
          {user.bio && (
            <div className="text-xs text-slate-700 bg-white p-4 rounded-xl border border-slate-200 leading-relaxed">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Executive Profile Summary
              </span>
              {user.bio}
            </div>
          )}

          {/* Endorsed Skills */}
          {skills.length > 0 && (
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2 font-mono">
                Verified Capabilities & Training
              </span>
              <div className="flex flex-wrap gap-1.5">
                {skills.map((s) => (
                  <span
                    key={s}
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800 font-mono shadow-2xs"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Verified Team Affiliations */}
          {/* Verified Team Affiliations & Official Roles */}
          {affiliations.length > 0 && (
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2 font-mono">
                Official Organization Affiliations & Roles
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {affiliations.map((t) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {t.logoUrl ? (
                        <img src={t.logoUrl} alt={t.name} className="h-7 w-7 rounded-lg object-cover shrink-0" />
                      ) : (
                        <Building2 className="h-6 w-6 text-orange-500 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <span className="font-bold text-slate-900 truncate block">{t.name}</span>
                        {t.customTitle ? (
                          <span className="text-[11px] font-semibold text-orange-600 truncate block">
                            {t.customTitle}
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400 capitalize block">
                            {t.role?.toLowerCase() || "Member"}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-mono font-bold shrink-0 ml-2">
                      Accredited
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent Deliverables */}
          {user.taskSubmissions && user.taskSubmissions.length > 0 && (
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2 font-mono">
                Audited Field Deliverables & Operations ({user.taskSubmissions.length})
              </span>
              <div className="divide-y divide-slate-100 bg-white rounded-xl border border-slate-200 overflow-hidden text-xs">
                {user.taskSubmissions.slice(0, 4).map((sub) => (
                  <div key={sub.id} className="p-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="font-bold text-slate-900 block truncate">{sub.task?.title}</span>
                      <span className="text-[11px] text-slate-500">
                        {(sub.task?.parentInitiative || sub.task?.initiative)?.team?.name || "Team"} • Verified on {new Date(sub.reviewedAt || sub.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <span className="font-mono font-bold text-orange-600 bg-orange-50 px-2 py-0.5 rounded shrink-0">
                      +{sub.approvedHours ?? sub.submittedHours} hrs
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bottom Cryptographic Ledger Verification with QR Code */}
          <div className="p-4 rounded-2xl bg-white border-2 border-slate-900 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-2 rounded-xl bg-slate-50 border border-slate-200 shrink-0">
                <QRCodeSVG value={publicVerifyUrl} size={70} level="M" />
              </div>
              <div className="space-y-0.5">
                <span className="text-[10px] font-mono uppercase font-bold text-slate-500">
                  PUBLIC VERIFICATION LEDGER
                </span>
                <h4 className="text-xs font-bold text-slate-900">
                  Scan QR code for real-time proof
                </h4>
                <p className="text-[10px] text-slate-500 font-mono truncate max-w-xs">
                  {publicVerifyUrl}
                </p>
              </div>
            </div>

            <div className="text-right font-mono text-[10px] text-slate-500 space-y-0.5 shrink-0">
              <div>
                <span>REGISTRY RECORD: </span>
                <strong className="text-slate-900">{certCode}</strong>
              </div>
              <div className="flex items-center gap-1 justify-end text-emerald-600 font-bold">
                <Lock className="h-3 w-3" />
                <span>Immutable Proof of Contribution</span>
              </div>
            </div>
          </div>

          {/* Academic Supervisor / Advisor Verification Seal & Signature */}
          {isAcademic && (
            <div className="p-4 rounded-2xl bg-white border-2 border-indigo-900/40 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700 shrink-0">
                  <GraduationCap className="h-6 w-6" />
                </div>
                <div>
                  <span className="text-[10px] font-mono uppercase font-bold text-indigo-700 block">
                    تصديق واعتماد المشرف الأكاديمي (ACADEMIC ADVISOR ATTESTATION)
                  </span>
                  <h4 className="text-xs font-bold text-slate-900">
                    {advisorMember?.user?.name || advisorMember?.customTitle || "المشرف الأكاديمي المعتمد"}
                  </h4>
                  <p className="text-[10px] text-slate-500 font-mono">
                    {academicTeam?.advisorEmail ? `Advisor Email: ${academicTeam.advisorEmail}` : "سجل معتمد ومراجع للمهام والأبحاث اللاصفية"}
                  </p>
                </div>
              </div>

              <div className="text-center sm:text-end border-t sm:border-t-0 sm:border-s sm:ps-6 pt-3 sm:pt-0 border-slate-200">
                <div className="font-serif italic text-base font-black text-indigo-950 tracking-wider">
                  {advisorMember?.user?.name || "Dr. Academic Advisor"}
                </div>
                <span className="text-[9px] uppercase tracking-widest text-emerald-700 font-bold block mt-0.5">
                  ✓ توقيع رقمي معتمد (Official Seal)
                </span>
              </div>
            </div>
          )}

          {/* Verified Official Legal Disclaimer */}
          <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200 text-center">
            <p className="text-[11px] leading-relaxed text-slate-600 font-medium font-sans">
              {isAr
                ? "هذا السجل يمثل توثيقاً مستقلاً للأنشطة والمهام المنجزة عبر منصة Voluntheus، ولا يعتبر وثيقة أو شهادة تخرج أكاديمية رسمية من المؤسسة التعليمية، مالم يتم التصديق عليها بشكل مباشر من الجهات الجامعية المختصة."
                : "This document represents an independent audit of civic and academic tasks completed on the Voluntheus platform and does not constitute a formal university graduation certificate unless directly attested by authorized institutions."}
            </p>
          </div>
        </div>

        {/* Modal Controls */}
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 print:hidden">
          {/* Language Toggle Pill */}
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setDocLanguage("ar")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                isAr
                  ? "bg-white text-brand-navy shadow-xs border border-slate-200"
                  : "text-slate-600 hover:text-brand-navy"
              }`}
            >
              تصدير بالعربية
            </button>
            <button
              type="button"
              onClick={() => setDocLanguage("en")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                !isAr
                  ? "bg-white text-brand-navy shadow-xs border border-slate-200"
                  : "text-slate-600 hover:text-brand-navy"
              }`}
            >
              Export in English
            </button>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <a
              href={publicVerifyUrl}
              target="_blank"
              rel="noreferrer"
              className="hidden md:flex items-center gap-1.5 text-xs text-orange-600 hover:underline font-mono font-bold mr-2"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Verify Live</span>
            </a>

            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              {isAr ? "إغلاق" : "Close"}
            </button>
            <button
              onClick={handlePrint}
              className={`px-5 py-2 rounded-xl ${isAcademic ? "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/20" : "bg-orange-500 hover:bg-orange-600 shadow-orange-500/20"} text-white text-xs font-bold transition-all shadow-md flex items-center gap-2`}
            >
              <Printer className="h-3.5 w-3.5" />
              <span>{isAr ? `طباعة / تصدير (PDF)` : `Print / Export (PDF)`}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return mounted ? createPortal(modalContent, document.body) : modalContent;
}
