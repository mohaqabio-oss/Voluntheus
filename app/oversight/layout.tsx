import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  FileSpreadsheet,
  Landmark,
  LayoutDashboard,
  Lock,
  Settings,
} from "lucide-react";
import { isAuthGuardError, requireOversightSupervisor } from "@/lib/auth-guards";
import { OversightSignoutButton } from "@/components/oversight/oversight-signout-button";

export default async function OversightLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let ctx: Awaited<ReturnType<typeof requireOversightSupervisor>> | null = null;
  try {
    ctx = await requireOversightSupervisor();
  } catch (err) {
    if (isAuthGuardError(err) && err.code === "UNAUTHORIZED") {
      redirect("/login?callbackUrl=/oversight");
    }
    redirect("/dashboard");
  }

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col print:bg-white"
    >
      {/* Top Official Oversight Shell Header (Hidden on Print) */}
      <header
        data-print-hide="true"
        className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white shadow-xs print:hidden"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Entity Emblem & Title */}
          <div className="flex items-center gap-3 min-w-0">
            {ctx.entity?.logoUrl ? (
              <img
                src={ctx.entity.logoUrl}
                alt={ctx.entity.name}
                className="h-10 w-10 rounded-xl object-contain border border-[#E2E8F0] bg-white p-1 shrink-0"
              />
            ) : (
              <div className="h-10 w-10 rounded-xl bg-[#0D9488] text-white flex items-center justify-center shrink-0">
                <Landmark className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#0F172A] truncate">
                  {ctx.entity?.name || "بوابة الجهات الرقابية الرسمية"}
                </span>
                <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-2.5 py-0.5 text-[10px] font-bold text-[#0D9488] shrink-0">
                  <Lock className="h-3 w-3" />
                  <span>رقابة وقراءة فقط</span>
                </span>
              </div>
              <p className="text-[11px] text-[#475569] truncate">
                {ctx.user.name || ctx.user.email}
                {ctx.supervisorTitle ? ` • ${ctx.supervisorTitle}` : ""}
              </p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex items-center gap-2">
            <Link
              href="/oversight"
              prefetch={false}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#0D9488] hover:text-[#0D9488] px-3 py-1.5 text-xs font-bold text-[#0F172A] transition-colors"
            >
              <LayoutDashboard className="h-3.5 w-3.5 text-[#0D9488]" />
              <span className="hidden sm:inline">لوحة المتابعة</span>
            </Link>

            <Link
              href="/oversight/report"
              prefetch={false}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] px-3 py-1.5 text-xs font-bold text-white transition-colors"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">التقرير الشهري الرسمي</span>
              <span className="sm:hidden">التقرير</span>
            </Link>

            {ctx.isMasterAdmin && (
              <Link
                href="/dashboard/admin/settings"
                prefetch={false}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white hover:border-[#0D9488] hover:text-[#0D9488] px-3 py-1.5 text-xs font-semibold text-[#475569] transition-colors"
              >
                <Settings className="h-3.5 w-3.5" />
                <span className="hidden md:inline">إدارة الجهات</span>
              </Link>
            )}

            <OversightSignoutButton />
          </nav>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 print:max-w-none print:p-0">
        {children}
      </main>
    </div>
  );
}
