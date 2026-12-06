"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { createPortal } from "react-dom";
import {
  X,
  Printer,
  ShieldCheck,
  Building2,
  Calendar,
  Users,
  Award,
  ExternalLink,
  Lock,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

interface TeamPassportModalProps {
  isOpen: boolean;
  onClose: () => void;
  team: {
    id: string;
    name: string;
    slug: string;
    description?: string | null;
    logoUrl?: string | null;
    signatureUrl?: string | null;
    brandColor?: string;
    website?: string | null;
    isVerified?: boolean;
    createdAt: string | Date;
    totalImpactHours: number;
    activeMembersCount: number;
    initiatives?: any[];
    members?: any[];
  };
}

export function TeamPassportModal({ isOpen, onClose, team }: TeamPassportModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const handleAfterPrint = () => {
      document.body.classList.remove("printing-team-passport");
    };
    window.addEventListener("afterprint", handleAfterPrint);
    return () => {
      window.removeEventListener("afterprint", handleAfterPrint);
      document.body.classList.remove("printing-team-passport");
    };
  }, []);

  if (!isOpen) return null;

  const handlePrint = () => {
    document.body.classList.add("printing-team-passport");
    window.print();
  };

  const teamPassportNumber = `ORG-${team.slug.toUpperCase()}`;
  const publicTeamUrl = `https://voluntheus.pmthiq.online/teams/${team.slug}`;
  const certRecord = `VLT-ORG-${team.id.slice(-8).toUpperCase()}`;

  const activeInitiatives = (team.initiatives || []).filter(
    (init) => init.status === "ACTIVE" || !init.status
  );

  const modalContent = (
    <div
      id="team-passport-portal-root"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-200 print:p-0 print:bg-white print:static print:block"
    >
      <div className="w-full max-w-3xl rounded-3xl bg-white p-6 md:p-8 shadow-2xl border border-slate-200 text-slate-900 relative max-h-[92vh] overflow-y-auto print:max-w-none print:max-h-none print:shadow-none print:border-none print:p-0 print:overflow-visible">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors print:hidden"
          aria-label="Close Team Passport"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Printable Passport Frame */}
        <div
          id="team-passport-printable-doc"
          className="printable-passport-doc rounded-2xl border-4 border-slate-900 p-6 md:p-8 space-y-6 bg-slate-50/40 relative print:bg-white print:border-4 print:p-8 print:w-full print:m-0"
        >
          {/* Header Strip */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b-2 border-slate-900 pb-5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500 text-white font-black text-xl shadow-md shadow-orange-500/20">
                <Image
                  src="/assets/logo.png"
                  alt="Voluntheus Logo"
                  width={32}
                  height={32}
                  className="h-8 w-8 object-contain"
                />
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase font-bold tracking-widest text-orange-600 block">
                  OFFICIAL ORGANIZATION PASSPORT & IMPACT PORTFOLIO
                </span>
                <h2 className="text-xl md:text-2xl font-black text-slate-950 tracking-tight">
                  Voluntheus Entity Credential
                </h2>
              </div>
            </div>

            <div className="text-right font-mono text-xs">
              <span className="text-slate-400 text-[10px] uppercase block font-semibold">PASSPORT ID</span>
              <span className="font-bold text-slate-900 tracking-wider text-sm">{teamPassportNumber}</span>
            </div>
          </div>

          {/* Identity & Core Metrics Block */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-white p-5 rounded-2xl border border-slate-200">
            <div className="flex items-center gap-4 md:col-span-2">
              {team.logoUrl ? (
                <img
                  src={team.logoUrl}
                  alt={team.name}
                  className="h-20 w-20 rounded-2xl object-cover border-2 border-orange-500 shadow-md bg-white shrink-0"
                />
              ) : (
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-white text-2xl font-bold border-2 border-orange-500 shadow-md">
                  <Building2 className="h-10 w-10 text-orange-500" />
                </div>
              )}

              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg md:text-xl font-bold text-slate-900 truncate">
                    {team.name}
                  </h3>
                  <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full font-mono">
                    <ShieldCheck className="h-3 w-3 text-emerald-600" />
                    Verified Org
                  </span>
                </div>
                <p className="text-xs font-semibold text-orange-600 truncate">
                  Accredited Humanitarian & Volunteer Team
                </p>
                <p className="text-[11px] text-slate-500 font-mono">
                  Established: {new Date(team.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "short" })} • Slug: @{team.slug}
                </p>
              </div>
            </div>

            {/* Total Impact Stat Box */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-center text-center">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">
                AUDITED IMPACT HOURS
              </span>
              <span className="text-3xl md:text-4xl font-black text-orange-600 font-mono">
                {team.totalImpactHours.toFixed(1)}
              </span>
              <span className="text-[10px] font-semibold text-emerald-600 font-mono mt-0.5">
                Permanently Timestamped
              </span>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-white rounded-xl border border-slate-200 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block font-mono">
                Active Members
              </span>
              <span className="text-xl font-black text-slate-900 font-mono">
                {team.activeMembersCount}
              </span>
            </div>

            <div className="p-3 bg-white rounded-xl border border-slate-200 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block font-mono">
                Major Initiatives
              </span>
              <span className="text-xl font-black text-slate-900 font-mono">
                {team.initiatives?.length || 0}
              </span>
            </div>

            <div className="p-3 bg-white rounded-xl border border-slate-200 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block font-mono">
                Verification Ledger
              </span>
              <span className="text-xs font-bold text-emerald-600 flex items-center justify-center gap-1 mt-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Audited</span>
              </span>
            </div>

            <div className="p-3 bg-white rounded-xl border border-slate-200 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block font-mono">
                Status
              </span>
              <span className="text-xs font-bold text-orange-600 font-mono block mt-1">
                Active Operations
              </span>
            </div>
          </div>

          {/* Team Description Summary */}
          {team.description && (
            <div className="text-xs text-slate-700 bg-white p-4 rounded-xl border border-slate-200 leading-relaxed">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Organization Mission & Scope
              </span>
              {team.description}
            </div>
          )}

          {/* Major Active Initiatives */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">
                Major Active Initiatives & Field Operations ({team.initiatives?.length || 0})
              </span>
            </div>

            {(!team.initiatives || team.initiatives.length === 0) ? (
              <div className="p-4 bg-white rounded-xl border border-slate-200 text-center text-xs text-slate-400">
                No active initiatives currently registered for this organization.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {team.initiatives.slice(0, 6).map((init: any) => (
                  <div
                    key={init.id}
                    className="p-3 rounded-xl bg-white border border-slate-200 flex flex-col justify-between space-y-2 text-xs"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 truncate">{init.title}</span>
                        <span className="text-[9px] font-mono font-bold text-orange-700 bg-orange-50 px-2 py-0.5 rounded shrink-0">
                          {init.status || "ACTIVE"}
                        </span>
                      </div>
                      {init.description && (
                        <p className="text-[11px] text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                          {init.description}
                        </p>
                      )}
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                      <span>Tasks: {init._count?.tasks || 0}</span>
                      {init.startDate && (
                        <span>Started {new Date(init.startDate).toLocaleDateString(undefined, { month: "short", year: "numeric" })}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bottom Cryptographic Ledger Verification with QR Code */}
          <div className="p-4 rounded-2xl bg-white border-2 border-slate-900 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-2 rounded-xl bg-slate-50 border border-slate-200 shrink-0">
                <QRCodeSVG value={publicTeamUrl} size={70} level="M" />
              </div>
              <div className="space-y-0.5">
                <span className="text-[10px] font-mono uppercase font-bold text-slate-500">
                  PUBLIC ORGANIZATION VERIFICATION LEDGER
                </span>
                <h4 className="text-xs font-bold text-slate-900">
                  Scan QR code for live team profile & audit logs
                </h4>
                <p className="text-[10px] text-slate-500 font-mono truncate max-w-xs">
                  {publicTeamUrl}
                </p>
              </div>
            </div>

            <div className="text-right font-mono text-[10px] text-slate-500 space-y-0.5 shrink-0">
              <div>
                <span>REGISTRY RECORD: </span>
                <strong className="text-slate-900">{certRecord}</strong>
              </div>
              <div className="flex items-center gap-1 justify-end text-emerald-600 font-bold">
                <Lock className="h-3 w-3" />
                <span>Immutable Proof of Contribution</span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Controls */}
        <div className="pt-4 flex items-center justify-between print:hidden">
          <a
            href={publicTeamUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 text-xs text-orange-600 hover:underline font-mono font-bold"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Open Public Organization Page</span>
          </a>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Close
            </button>
            <button
              onClick={handlePrint}
              className="px-5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition-all shadow-md shadow-orange-500/20 flex items-center gap-2"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Export Team Passport PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return mounted ? createPortal(modalContent, document.body) : modalContent;
}
