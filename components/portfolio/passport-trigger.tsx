"use client";

import React, { useState } from "react";
import { FileText } from "lucide-react";
import { PassportModal } from "./passport-modal";

interface PassportTriggerButtonProps {
  user: any;
}

export function PassportTriggerButton({ user }: PassportTriggerButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors shrink-0 cursor-pointer"
      >
        <FileText className="h-4 w-4" />
        <span>تصدير جواز الأثر</span>
      </button>

      <PassportModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        user={user}
      />
    </>
  );
}
