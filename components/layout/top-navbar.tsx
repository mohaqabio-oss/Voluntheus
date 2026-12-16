"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { isAdminTeamRole } from "@/lib/team-permissions";
import {
  Building2,
  ExternalLink,
  Menu,
  X,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  User,
  LayoutDashboard,
  LogOut,
  ChevronDown,
} from "lucide-react";

interface TopNavbarProps {
  customShortcutUrl?: string;
  customShortcutText?: string;
}

export function TopNavbar({
  customShortcutUrl = "",
  customShortcutText = "",
}: TopNavbarProps) {
  const { data: session, status } = useSession();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  const isAuthenticated = status === "authenticated" && Boolean(session?.user);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setUserDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Volunteer directory link completely removed for volunteer privacy
  const navLinks = [
    { href: "/explore/teams", label: "Explore Teams", icon: Building2 },
    { href: "/about", label: "About", icon: ShieldCheck },
  ];

  const isActive = (path: string) => pathname === path;

  const userDisplayName = session?.user?.name || session?.user?.email?.split("@")[0] || "User";
  const userInitials = (userDisplayName.substring(0, 2)).toUpperCase();

  const roleLabel =
    session?.user?.globalRole === "MASTER_ADMIN"
      ? "Master Admin"
      : isAdminTeamRole(session?.user?.activeTeamRole)
      ? "Team Admin"
      : "Verified Member";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-brand-navy-light bg-brand-navy text-white shadow-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-3 group">
          <Image
            src="/assets/logo.png"
            alt="Voluntheus Logo"
            width={40}
            height={40}
            className="h-10 w-10 shrink-0 object-contain group-hover:scale-105 transition-transform"
            priority
          />
          <div className="flex flex-col">
            <span className="font-extrabold text-xl tracking-tight text-white flex items-center">
              Voluntheus
            </span>
            <span className="text-[10px] text-slate-400 font-medium -mt-1 hidden sm:inline">
              Verified Volunteer Impact
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-1 lg:gap-2">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  active
                    ? "bg-brand-navy-light text-white shadow-xs"
                    : "text-slate-300 hover:text-white hover:bg-brand-navy-light/60"
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? "text-brand-orange" : "text-slate-400"}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {/* Prominent Shortcut Badge */}
          {customShortcutUrl && (
            <a
              href={customShortcutUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-navy-dark border border-brand-navy-light text-slate-300 text-xs font-medium hover:text-white hover:border-brand-orange/50 transition-all ml-2"
              title={customShortcutText}
            >
              <Sparkles className="h-3 w-3 text-brand-orange animate-pulse" />
              <span className="max-w-[150px] truncate">{customShortcutText}</span>
              <ExternalLink className="h-2.5 w-2.5 text-slate-400" />
            </a>
          )}
        </nav>

        {/* Right CTAs / Authenticated User Menu */}
        <div className="hidden sm:flex items-center gap-3">
          {isAuthenticated ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className="flex items-center gap-2.5 p-1.5 pr-3 rounded-xl bg-brand-navy-dark border border-brand-navy-light hover:border-slate-600 transition-colors"
                aria-expanded={userDropdownOpen}
                aria-haspopup="true"
              >
                {session?.user?.image ? (
                  <img
                    src={session.user.image}
                    alt={userDisplayName}
                    className="h-8 w-8 rounded-lg object-cover ring-1 ring-brand-orange/40"
                  />
                ) : (
                  <div className="h-8 w-8 rounded-lg bg-brand-orange/20 border border-brand-orange/40 text-brand-orange flex items-center justify-center font-bold text-xs font-mono">
                    {userInitials}
                  </div>
                )}
                <div className="flex flex-col text-start">
                  <span className="text-xs font-bold text-white leading-tight max-w-[120px] truncate">
                    {userDisplayName}
                  </span>
                  <span className="text-[10px] text-slate-400 leading-tight">
                    {roleLabel}
                  </span>
                </div>
                <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform ${userDropdownOpen ? "rotate-180" : ""}`} />
              </button>

              {/* User Dropdown */}
              {userDropdownOpen && (
                <div
                  dir="rtl"
                  className="absolute right-0 mt-2 w-60 rounded-2xl bg-brand-navy-dark border border-slate-700 shadow-2xl p-2 z-50 animate-in fade-in-50 slide-in-from-top-2"
                >
                  <div className="p-2.5 border-b border-slate-800 mb-1">
                    <p className="text-xs font-bold text-white truncate">{userDisplayName}</p>
                    <p className="text-[11px] text-slate-400 truncate">{session?.user?.email}</p>
                    <span className="inline-block mt-1.5 px-2 py-0.5 rounded text-[10px] font-semibold bg-brand-navy-light text-brand-orange">
                      {roleLabel}
                    </span>
                  </div>

                  <div className="space-y-0.5">
                    <Link
                      href="/dashboard"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:text-white hover:bg-brand-navy-light transition-colors"
                    >
                      <LayoutDashboard className="h-4 w-4 text-brand-orange" />
                      <span>لوحة التحكم الرئيسية</span>
                    </Link>

                    <Link
                      href="/dashboard/my-applications"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:text-white hover:bg-brand-navy-light transition-colors"
                    >
                      <Building2 className="h-4 w-4 text-emerald-400" />
                      <span>طلباتي (طلبات الانضمام)</span>
                    </Link>

                    <Link
                      href="/dashboard/settings"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:text-white hover:bg-brand-navy-light transition-colors"
                    >
                      <User className="h-4 w-4 text-slate-400" />
                      <span>الملف الشخصي والإعدادات</span>
                    </Link>
                  </div>

                  <div className="pt-1 mt-1 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => signOut({ callbackUrl: "/" })}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-red-400 hover:text-red-300 hover:bg-red-950/40 transition-colors text-start"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>تسجيل الخروج</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link
                href="/login"
                className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-200 hover:text-white hover:bg-brand-navy-light transition-colors"
              >
                تسجيل الدخول
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-orange text-white text-xs font-bold hover:bg-brand-orange-hover shadow-sm hover:shadow-md transition-all active:scale-95"
              >
                <span>إنشاء حساب</span>
                <ArrowRight className="h-3.5 w-3.5 rotate-180" />
              </Link>
            </>
          )}
        </div>

        {/* Mobile Hamburger Button */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-brand-navy-light transition-colors"
          aria-label="Toggle Navigation Menu"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-brand-navy-light bg-brand-navy-dark px-4 py-4 space-y-3">
          <nav className="flex flex-col space-y-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                    active
                      ? "bg-brand-navy-light text-white"
                      : "text-slate-300 hover:text-white hover:bg-brand-navy-light/50"
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? "text-brand-orange" : "text-slate-400"}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            {customShortcutUrl && (
              <a
                href={customShortcutUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-brand-navy text-xs font-medium text-slate-300 hover:text-white mt-1"
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5 text-brand-orange" />
                  <span>{customShortcutText}</span>
                </div>
                <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
              </a>
            )}
          </nav>

          <div className="pt-3 border-t border-brand-navy-light flex flex-col gap-2" dir="rtl">
            {isAuthenticated ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-brand-navy border border-slate-700">
                  {session?.user?.image ? (
                    <img
                      src={session.user.image}
                      alt={userDisplayName}
                      className="h-9 w-9 rounded-lg object-cover ring-1 ring-brand-orange/40"
                    />
                  ) : (
                    <div className="h-9 w-9 rounded-lg bg-brand-orange/20 text-brand-orange font-mono font-bold flex items-center justify-center text-xs">
                      {userInitials}
                    </div>
                  )}
                  <div className="flex flex-col min-w-0 text-start">
                    <span className="text-xs font-bold text-white truncate">{userDisplayName}</span>
                    <span className="text-[10px] text-slate-400 truncate">{session?.user?.email}</span>
                  </div>
                </div>

                <Link
                  href="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full py-2.5 text-center rounded-lg bg-brand-orange text-white text-xs font-bold hover:bg-brand-orange-hover shadow-sm transition-colors flex items-center justify-center gap-1.5"
                >
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  <span>لوحة التحكم الرئيسية</span>
                </Link>

                <Link
                  href="/dashboard/my-applications"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full py-2.5 text-center rounded-lg bg-brand-navy border border-slate-700 text-white text-xs font-bold hover:bg-brand-navy-light transition-colors flex items-center justify-center gap-1.5"
                >
                  <Building2 className="h-3.5 w-3.5 text-emerald-400" />
                  <span>طلباتي (طلبات الانضمام)</span>
                </Link>

                <Link
                  href="/dashboard/settings"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full py-2.5 text-center rounded-lg bg-brand-navy border border-slate-700 text-white text-xs font-bold hover:bg-brand-navy-light transition-colors flex items-center justify-center gap-1.5"
                >
                  <User className="h-3.5 w-3.5 text-slate-400" />
                  <span>الملف الشخصي والإعدادات</span>
                </Link>

                <button
                  type="button"
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="w-full py-2.5 text-center rounded-lg border border-red-800/60 bg-red-950/20 text-xs font-semibold text-red-400 hover:text-red-300 transition-colors flex items-center justify-center gap-1.5"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>تسجيل الخروج</span>
                </button>
              </div>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full py-2.5 text-center rounded-lg border border-brand-navy-light text-xs font-semibold text-white hover:bg-brand-navy-light transition-colors"
                >
                  تسجيل الدخول
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full py-2.5 text-center rounded-lg bg-brand-orange text-white text-xs font-bold hover:bg-brand-orange-hover shadow-sm transition-colors flex items-center justify-center gap-1.5"
                >
                  <span>إنشاء حساب جديد</span>
                  <ArrowRight className="h-3.5 w-3.5 rotate-180" />
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
