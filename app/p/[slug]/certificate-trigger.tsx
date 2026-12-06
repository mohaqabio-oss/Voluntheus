"use client";

import React, { useState } from "react";
import { Award } from "lucide-react";
import { CertificateModal } from "@/components/portfolio/certificate-modal";

interface CertificateTriggerProps {
  volunteerName: string;
  totalHours: number;
  serialNumber?: string | null;
  uniqueVerifyCode?: string | null;
  verificationHash?: string;
  issuedAt: string | Date;
  teamName?: string | null;
  teamLogoUrl?: string | null;
  signatureUrl?: string | null;
  brandColor?: string | null;
  title?: string | null;
}

export function CertificateTriggerButton({
  volunteerName,
  totalHours,
  serialNumber,
  uniqueVerifyCode,
  verificationHash,
  issuedAt,
  teamName,
  teamLogoUrl,
  signatureUrl,
  brandColor,
  title,
}: CertificateTriggerProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
      >
        <Award className="h-4 w-4 text-[#0D9488]" />
        <span>عرض الشهادة الرقمية</span>
      </button>

      <CertificateModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        volunteerName={volunteerName}
        totalHours={totalHours}
        serialNumber={serialNumber}
        uniqueVerifyCode={uniqueVerifyCode}
        verificationHash={verificationHash}
        issuedAt={issuedAt}
        teamName={teamName}
        teamLogoUrl={teamLogoUrl}
        signatureUrl={signatureUrl}
        brandColor={brandColor}
        title={title}
      />
    </>
  );
}
