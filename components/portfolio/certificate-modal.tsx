"use client";

import React from "react";
import { X, Award, Printer, ShieldCheck, CheckCircle2, Lock, ExternalLink, Building2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

interface CertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  volunteerName: string;
  totalHours: number;
  uniqueVerifyCode?: string | null;
  serialNumber?: string | null;
  verificationHash?: string;
  issuedAt: string | Date;
  teamName?: string | null;
  teamLogoUrl?: string | null;
  signatureUrl?: string | null;
  brandColor?: string | null;
  title?: string | null;
}

export function CertificateModal({
  isOpen,
  onClose,
  volunteerName,
  totalHours,
  uniqueVerifyCode,
  serialNumber,
  verificationHash,
  issuedAt,
  teamName,
  teamLogoUrl,
  signatureUrl,
  brandColor,
  title,
}: CertificateModalProps) {
  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const code = uniqueVerifyCode || serialNumber || "VLT-VERIFIED";
  const verifyUrl = `https://voluntheus.pmthiq.online/verify/${code}`;
  const effectiveBrandColor = brandColor || "#1E293B";
  const certificateTitle = title || "Certificate of Community Contribution";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200 print:p-0 print:bg-white print:static print:block">
      <div className="w-full max-w-2xl rounded-2xl bg-white p-6 md:p-8 shadow-2xl border border-slate-200 text-brand-dark relative max-h-[90vh] overflow-y-auto print:max-w-none print:max-h-none print:shadow-none print:border-none print:p-0 print:overflow-visible">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors print:hidden"
          aria-label="Close modal"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Certificate Outer Frame */}
        <div
          id="certificate-frame"
          style={{ borderColor: effectiveBrandColor }}
          className="border-4 border-double p-6 md:p-10 rounded-xl text-center space-y-6 bg-slate-50/40 relative print:bg-white print:border-4 print:p-8 print:w-full print:m-0 shadow-inner"
        >
          {/* Header Seal & Team Emblem */}
          <div className="flex items-center justify-center gap-4 mx-auto">
            {teamLogoUrl ? (
              <img
                src={teamLogoUrl}
                alt={teamName || "Team"}
                className="h-16 w-16 rounded-2xl object-cover border-2 shadow-md bg-white"
                style={{ borderColor: effectiveBrandColor }}
              />
            ) : (
              <div
                className="flex h-16 w-16 items-center justify-center rounded-2xl text-white shadow-md border-2"
                style={{ backgroundColor: effectiveBrandColor, borderColor: "#F97316" }}
              >
                <Award className="h-9 w-9 text-brand-orange" />
              </div>
            )}
          </div>

          <div className="space-y-1">
            <span
              className="text-[11px] font-bold uppercase tracking-widest font-mono block"
              style={{ color: effectiveBrandColor }}
            >
              {teamName ? `${teamName} • Official Verified Credential` : "Official Verification Record"}
            </span>
            <h2 className="text-2xl md:text-3xl font-serif font-bold text-brand-navy tracking-tight">
              {certificateTitle}
            </h2>
            <p className="text-xs text-brand-muted max-w-md mx-auto">
              This digitally verified credential recognizes outstanding dedication, relief field service, and logged volunteer impact hours.
            </p>
          </div>

          {/* Volunteer Recipient */}
          <div className="py-3 border-y border-slate-200/80 my-4 space-y-1 bg-white/60 rounded-lg">
            <span className="text-xs text-brand-muted uppercase tracking-wider block font-medium">Awarded To</span>
            <h3 className="text-2xl md:text-3xl font-bold text-brand-dark tracking-tight">
              {volunteerName}
            </h3>
          </div>

          {/* Hours Logged */}
          <div className="space-y-1">
            <span className="text-xs text-slate-600">for officially completing and verifying</span>
            <div
              className="text-3xl md:text-4xl font-extrabold font-mono"
              style={{ color: effectiveBrandColor }}
            >
              {totalHours.toFixed(1)} Impact Hours
            </div>
            <span className="text-xs text-slate-500 max-w-sm mx-auto block leading-relaxed">
              Audited by accredited community coordinators and permanently timestamped on the Voluntheus platform.
            </span>
          </div>

          {/* Dynamic Signatures & QR Code Section */}
          <div className="pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end bg-white p-4 rounded-xl border border-slate-200">
            {/* Left: Organization / Team Info */}
            <div className="text-left space-y-1">
              <span className="text-slate-400 block font-mono text-[9px] uppercase">Issuing Organization</span>
              <div className="flex items-center gap-1.5 font-bold text-xs text-brand-navy">
                <Building2 className="h-3.5 w-3.5 text-brand-orange shrink-0" />
                <span className="truncate">{teamName || "Voluntheus Network"}</span>
              </div>
              <div className="text-[10px] text-slate-500 font-mono">
                Issued: {new Date(issuedAt).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}
              </div>
            </div>

            {/* Center: Live Verification QR Code */}
            <div className="flex flex-col items-center justify-center p-2 rounded-lg bg-slate-50 border border-slate-100">
              <div className="bg-white p-1.5 rounded-md shadow-xs border border-slate-200">
                <QRCodeSVG value={verifyUrl} size={64} level="M" />
              </div>
              <span className="text-[9px] font-mono text-slate-500 mt-1 uppercase font-bold tracking-tight">
                Scan to Verify
              </span>
            </div>

            {/* Right: Official Signature Block */}
            <div className="text-right space-y-1">
              <span className="text-slate-400 block font-mono text-[9px] uppercase">Authorized Signature</span>
              <div className="flex flex-col items-end">
                {signatureUrl ? (
                  <img
                    src={signatureUrl}
                    alt="Authorized Signature"
                    className="h-10 max-w-[140px] object-contain"
                  />
                ) : (
                  <div className="font-serif italic text-base text-slate-700 font-semibold px-2">
                    Verified Lead Coordinator
                  </div>
                )}
                <div className="w-32 border-b border-slate-400 mt-0.5" />
                <span className="text-[9px] text-slate-500 font-medium mt-0.5 block">
                  Lead Coordinator / Director
                </span>
              </div>
            </div>
          </div>

          {/* Cryptographic Authenticity Strip */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-between text-[10px] text-slate-500 font-mono gap-2">
            <div>
              <span className="text-slate-400">CREDENTIAL ID: </span>
              <span className="font-bold text-brand-navy">{code}</span>
            </div>
            <div className="flex items-center gap-1 text-emerald-600 font-bold">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Tamper-Evident Ledger Record</span>
            </div>
          </div>
        </div>

        {/* Modal Action Controls */}
        <div className="pt-4 flex items-center justify-between print:hidden">
          <a
            href={verifyUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 text-xs text-brand-orange hover:underline font-mono font-medium"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Open Public Verification Page</span>
          </a>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Close
            </button>
            <button
              onClick={handlePrint}
              className="px-4 py-2 rounded-lg text-white text-xs font-semibold transition-colors shadow-sm flex items-center gap-1.5"
              style={{ backgroundColor: effectiveBrandColor }}
            >
              <Printer className="h-3.5 w-3.5 text-brand-orange" />
              <span>Print / Save PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

