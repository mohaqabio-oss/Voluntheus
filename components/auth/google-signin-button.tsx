"use client";

import React, { useEffect, useState } from "react";
import { getProviders, signIn } from "next-auth/react";
import { Loader2 } from "lucide-react";

interface GoogleSignInButtonProps {
  callbackUrl?: string;
  label?: string;
  showDivider?: boolean;
  dividerText?: string;
}

export function GoogleSignInButton({
  callbackUrl = "/dashboard",
  label = "المتابعة باستخدام حساب Google",
  showDivider = false,
  dividerText = "أو المتابعة بالبريد الإلكتروني",
}: GoogleSignInButtonProps) {
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    getProviders()
      .then((providers) => {
        if (active) {
          setGoogleEnabled(Boolean(providers?.google));
        }
      })
      .catch(() => {
        if (active) setGoogleEnabled(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!googleEnabled) {
    return null;
  }

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      await signIn("google", { callbackUrl });
    } catch {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={loading}
        className="w-full min-h-[46px] flex items-center justify-center gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-bold text-[#0F172A] shadow-xs hover:bg-[#F8FAFC] hover:border-[#0D9488]/40 focus:outline-none focus:ring-2 focus:ring-[#0D9488] transition-all disabled:opacity-60 cursor-pointer"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin text-[#0D9488]" />
            <span>جارٍ التحويل إلى Google...</span>
          </>
        ) : (
          <>
            <svg
              aria-hidden="true"
              className="h-5 w-5 shrink-0"
              viewBox="0 0 24 24"
            >
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>{label}</span>
          </>
        )}
      </button>

      {showDivider && (
        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-[#E2E8F0]" />
          <span className="mx-3 shrink-0 text-xs font-medium text-[#475569]">
            {dividerText}
          </span>
          <div className="flex-grow border-t border-[#E2E8F0]" />
        </div>
      )}
    </div>
  );
}
