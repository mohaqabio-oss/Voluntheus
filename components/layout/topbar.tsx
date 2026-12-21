"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  LogOut,
  Plus,
  Send,
  Settings,
  AlertCircle,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BusyStatusModal } from "@/components/user/busy-status-modal";
import { generateTelegramConnectUrl } from "@/lib/actions/users";
import { cn } from "@/lib/utils";
import {
  getRoleLabelArabic,
  type RoleView,
  type ShellTeamSummary,
  type ShellUserSummary,
} from "./nav-config";

interface TopbarProps {
  currentRole: RoleView;
  user: ShellUserSummary;
  activeTeam: ShellTeamSummary | null;
  teams: ShellTeamSummary[];
}

export function Topbar({ currentRole, user, activeTeam, teams }: TopbarProps) {
  const router = useRouter();
  const { update: updateSession } = useSession();

  const [selectedTeam, setSelectedTeam] = useState<ShellTeamSummary | null>(activeTeam);
  const [switchingTeam, setSwitchingTeam] = useState(false);
  const [showBusyModal, setShowBusyModal] = useState(false);
  const [connectingTelegram, setConnectingTelegram] = useState(false);
  const [busyUntil, setBusyUntil] = useState<Date | null>(
    user.busyUntil ? new Date(user.busyUntil) : null
  );
  const [busyReason, setBusyReason] = useState<string | null>(user.busyReason);

  const isBusy = Boolean(busyUntil && busyUntil > new Date());
  const isTelegramConnected = Boolean(user.telegramChatId);
  const isAdmin = currentRole === "TEAM_ADMIN" || currentRole === "MASTER_ADMIN";

  const handleConnectTelegram = async () => {
    if (connectingTelegram) return;
    setConnectingTelegram(true);
    try {
      const res = await generateTelegramConnectUrl();
      if (res.success && res.url) {
        window.open(res.url, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      console.error("[Topbar Telegram Link Error]", err);
    } finally {
      setConnectingTelegram(false);
    }
  };

  const handleSelectTeam = async (team: ShellTeamSummary) => {
    if (selectedTeam?.id === team.id || switchingTeam) return;
    setSwitchingTeam(true);
    setSelectedTeam(team);
    try {
      await updateSession({ activeTeamId: team.id });
      router.refresh();
    } finally {
      setSwitchingTeam(false);
    }
  };

  return (
    <>
      <header
        dir="rtl"
        className="sticky top-0 z-20 flex h-16 w-full items-center justify-between gap-2 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm px-3 sm:px-5 lg:px-6 text-[#0F172A]"
      >
        {/* Start Section: Team Switcher + Role Pill */}
        <div className="flex items-center gap-2.5 min-w-0">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                disabled={switchingTeam}
                className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-sm font-medium text-[#0F172A] hover:bg-slate-100 transition-colors focus:outline-none focus:ring-2 focus:ring-[#0D9488] max-w-[200px] sm:max-w-[260px]"
              >
                {selectedTeam?.logoUrl ? (
                  <img
                    src={selectedTeam.logoUrl}
                    alt={selectedTeam.name}
                    className="h-5 w-5 rounded-md object-cover shrink-0"
                  />
                ) : (
                  <Building2 className="h-4 w-4 text-[#0D9488] shrink-0" />
                )}
                <span className="truncate text-xs font-bold">
                  {selectedTeam?.name || "اختر الفريق"}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#475569] shrink-0" />
              </button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="start" className="w-64">
              <DropdownMenuLabel>الفرق والمنظمات المرتبطة</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {teams.length === 0 ? (
                <div className="px-2.5 py-2 text-xs text-[#475569]">
                  لا توجد فرق مسجلة حالياً
                </div>
              ) : (
                teams.map((team) => {
                  const isCurrent = selectedTeam?.id === team.id;
                  return (
                    <DropdownMenuItem
                      key={team.id}
                      onSelect={() => handleSelectTeam(team)}
                      className={cn(
                        "justify-between",
                        isCurrent && "bg-[#F0FDFA] text-[#0D9488] font-bold"
                      )}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        {team.logoUrl ? (
                          <img
                            src={team.logoUrl}
                            alt={team.name}
                            className="h-4 w-4 rounded object-cover shrink-0"
                          />
                        ) : (
                          <Building2 className="h-3.5 w-3.5 text-[#475569] shrink-0" />
                        )}
                        <span className="truncate">{team.name}</span>
                      </span>
                      {isCurrent && <Check className="h-3.5 w-3.5 text-[#0D9488] shrink-0" />}
                    </DropdownMenuItem>
                  );
                })
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="hidden xl:flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs">
            <span className="text-[#475569]">الدور:</span>
            <span className="font-bold text-[#0D9488]">{getRoleLabelArabic(currentRole)}</span>
          </div>
        </div>

        {/* End Section: Quick Create Task CTA + Availability + Telegram + Profile */}
        <div className="flex items-center gap-2 shrink-0">
          {isAdmin && (
            <Link
              href="/dashboard/tasks?create=1"
              prefetch={false}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0D9488] px-3 sm:px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F766E] transition-colors shadow-xs"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">مهمة جديدة</span>
            </Link>
          )}

          {/* Out of Office / Availability Toggle */}
          <button
            type="button"
            onClick={() => setShowBusyModal(true)}
            className={cn(
              "hidden md:inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
              isBusy
                ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]"
            )}
            title={
              isBusy
                ? `في إجازة حتى ${busyUntil ? busyUntil.toLocaleDateString("ar-SA") : ""}`
                : "تحديد حالة التفرغ أو الإجازة"
            }
          >
            <span
              className={cn(
                "h-2 w-2 rounded-full shrink-0",
                isBusy ? "bg-amber-500" : "bg-[#0D9488]"
              )}
            />
            <span>{isBusy ? "في إجازة" : "متاح"}</span>
          </button>

          {/* Telegram Quick Status */}
          {isTelegramConnected ? (
            <a
              href="https://t.me/VoluntheusBot"
              target="_blank"
              rel="noopener noreferrer"
              title="إشعارات تليجرام مفعلة"
              className="hidden lg:inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-teal-200 bg-[#F0FDFA] px-3 py-1.5 text-xs font-medium text-[#0F766E] hover:bg-teal-100/70 transition-colors"
            >
              <Send className="h-3.5 w-3.5 text-[#0D9488]" />
              <span>تليجرام متصل</span>
              <CheckCircle2 className="h-3.5 w-3.5 text-[#0D9488]" />
            </a>
          ) : (
            <button
              type="button"
              onClick={handleConnectTelegram}
              disabled={connectingTelegram}
              title="اربط حسابك بتليجرام لاستلام التنبيهات الفورية"
              className="hidden lg:inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#475569] hover:bg-slate-100 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5 text-[#0D9488]" />
              <span>{connectingTelegram ? "جاري التجهيز..." : "ربط تليجرام"}</span>
              <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
            </button>
          )}

          {/* User Profile Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex min-h-[44px] items-center gap-2 rounded-xl border border-transparent p-1.5 hover:border-[#E2E8F0] hover:bg-[#F8FAFC] transition-colors focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                aria-label="قائمة الحساب الشخصي"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name || "الصورة الشخصية"}
                    className="h-8 w-8 rounded-full object-cover border border-[#E2E8F0]"
                  />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0D9488] text-white font-bold text-xs">
                    {(user.name || "م").trim().substring(0, 1)}
                  </div>
                )}
                <span className="hidden md:inline text-xs font-semibold text-[#0F172A] max-w-[120px] truncate">
                  {user.name || "حسابي"}
                </span>
                <ChevronDown className="hidden md:inline h-3.5 w-3.5 text-[#475569]" />
              </button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-60">
              <div className="px-2.5 py-2">
                <p className="text-xs font-bold text-[#0F172A] truncate">
                  {user.name || "عضو الفريق"}
                </p>
                <p className="text-[11px] text-[#475569] truncate mt-0.5">{user.email}</p>
                <div className="mt-2 flex items-center gap-2 text-[11px] text-[#0F766E] bg-[#F0FDFA] rounded-lg px-2 py-1">
                  <Clock className="h-3 w-3 shrink-0" />
                  <span>{user.totalVerifiedHours} ساعة معتمدة</span>
                </div>
              </div>

              <DropdownMenuSeparator />

              <DropdownMenuItem onSelect={() => setShowBusyModal(true)}>
                <span
                  className={cn(
                    "h-2 w-2 rounded-full",
                    isBusy ? "bg-amber-500" : "bg-[#0D9488]"
                  )}
                />
                <span>حالة التفرغ والإجازات</span>
              </DropdownMenuItem>

              <DropdownMenuItem asChild>
                <Link href="/dashboard/me" prefetch={false} className="w-full">
                  <Settings className="h-3.5 w-3.5 text-[#475569]" />
                  <span>سجلّي وإعداداتي</span>
                </Link>
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                onSelect={() => signOut({ callbackUrl: "/login" })}
                className="text-red-600 focus:bg-red-50 focus:text-red-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>تسجيل الخروج</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <BusyStatusModal
        isOpen={showBusyModal}
        onClose={() => setShowBusyModal(false)}
        userId={user.id}
        initialBusyUntil={busyUntil}
        initialBusyReason={busyReason}
        onStatusChanged={(data) => {
          setBusyUntil(data.busyUntil);
          setBusyReason(data.busyReason);
        }}
      />
    </>
  );
}
