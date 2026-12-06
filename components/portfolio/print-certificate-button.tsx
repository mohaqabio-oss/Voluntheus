"use client";

import React from "react";
import { Printer } from "lucide-react";

interface PrintCertificateButtonProps {
  label?: string;
}

export function PrintCertificateButton({
  label = "طباعة أو حفظ الشهادة",
}: PrintCertificateButtonProps) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="print:hidden min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer"
    >
      <Printer className="h-4 w-4" />
      <span>{label}</span>
    </button>
  );
}
