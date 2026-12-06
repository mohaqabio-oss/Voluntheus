"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import {
  ShieldAlert,
  ShieldCheck,
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  Terminal,
  Server,
  ArrowLeft,
} from "lucide-react";
import { verifyAdminCredentials } from "@/lib/actions/auth";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Root administrator email and system passphrase are required.");
      return;
    }

    setLoading(true);
    try {
      // 1. Verify that the user has MASTER_ADMIN global role
      const roleCheck = await verifyAdminCredentials(email);
      if (!roleCheck.success) {
        setError(roleCheck.error || "Access denied. Insufficient administrative privileges.");
        setLoading(false);
        return;
      }

      // 2. Authorize via NextAuth
      const res = await signIn("credentials", {
        email: email.toLowerCase().trim(),
        password,
        redirect: false,
      });

      if (res?.error) {
        setError("Invalid administrative credentials. Attempt logged.");
        setLoading(false);
      } else {
        router.push("/dashboard/admin/settings");
        router.refresh();
      }
    } catch (err: any) {
      setError(err.message || "An administrative authorization fault occurred.");
      setLoading(false);
    }
  };

  return (
    <div className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 max-w-lg mx-auto">
      {/* Return Link */}
      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-brand-navy transition-colors font-medium"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Return to Public Portal</span>
        </Link>
      </div>

      {/* Header */}
      <div className="text-center space-y-3 mb-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-navy text-white shadow-lg border border-slate-700">
          <ShieldAlert className="h-7 w-7 text-brand-orange" />
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 text-slate-300 text-[11px] font-mono uppercase tracking-widest border border-slate-700">
          <Terminal className="h-3 w-3 text-brand-orange" />
          <span>Restricted System Gateway</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-brand-navy tracking-tight">
          Master Administration Access
        </h1>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          Authorized personnel only. Direct oversight of platform CMS, organizational verifications, and global telemetry.
        </p>
      </div>

      {/* Auth Card */}
      <div className="bg-white rounded-2xl border border-slate-300 p-6 sm:p-8 shadow-sm">
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
            <div>
              <span className="font-bold block">Security Notice</span>
              <span>{error}</span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
              Admin Identifier / Email
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Mail className="h-4 w-4" />
              </div>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@voluntheus.internal"
                className="block w-full pl-10 pr-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-mono text-xs focus:outline-none focus:ring-2 focus:ring-brand-navy focus:border-transparent transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
              System Passphrase
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Lock className="h-4 w-4" />
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••••••"
                className="block w-full pl-10 pr-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-mono text-xs focus:outline-none focus:ring-2 focus:ring-brand-navy focus:border-transparent transition-all"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2 text-[11px] text-slate-500 font-mono">
            <Server className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span>Audit log session: SHA-256 TLS Encrypted</span>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-bold text-sm text-white bg-brand-navy hover:bg-brand-navy-light shadow-md transition-all hover:scale-[1.01] active:scale-95 disabled:opacity-50 mt-3"
          >
            <span>{loading ? "Authenticating Root..." : "Authenticate Root Access"}</span>
            <ArrowRight className="h-4 w-4 text-brand-orange" />
          </button>
        </form>
      </div>

      <div className="mt-8 text-center text-[11px] text-slate-400">
        <p>Voluntheus System Core v2.4 • Unauthorized tampering is strictly prohibited</p>
      </div>
    </div>
  );
}
