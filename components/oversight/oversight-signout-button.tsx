"use client";

import React from "react";
import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";

export function OversightSignoutButton() {
  return (
    <button
      type="button"
      onClick={() => signOut({ callbackUrl: "/login" })}
      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 px-3 py-1.5 text-xs font-semibold text-[#475569] transition-colors cursor-pointer"
    >
      <LogOut className="h-3.5 w-3.5" />
      <span className="hidden sm:inline">تسجيل الخروج</span>
    </button>
  );
}
