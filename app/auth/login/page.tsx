"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LegacyLoginPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/login");
  }, [router]);

  return (
    <div className="min-h-screen w-full bg-brand-bg flex items-center justify-center">
      <div className="text-xs text-slate-500 font-mono">Redirecting to Voluntheus login...</div>
    </div>
  );
}
