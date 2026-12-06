"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { LogOut, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  getNavigationSections,
  getRoleLabelArabic,
  isNavItemActive,
  type NavItem,
  type RoleView,
  type ShellUserSummary,
} from "./nav-config";

interface MobileNavProps {
  currentRole: RoleView;
  user: ShellUserSummary;
}

export function MobileNav({ currentRole, user }: MobileNavProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const sections = getNavigationSections(currentRole);
  const allItems: NavItem[] = sections.flatMap((s) => s.items);
  // 4 primary bottom-bar tabs + "المزيد" button for RTL right-side drawer
  const primaryTabs = allItems.slice(0, 4);

  return (
    <>
      {/* Fixed Bottom Navigation Bar (< 768px) */}
      <nav
        dir="rtl"
        aria-label="التنقل السفلي"
        className="fixed bottom-0 inset-x-0 z-30 flex items-center justify-around border-t border-[#E2E8F0] bg-white/95 backdrop-blur-sm px-1 py-1 md:hidden"
      >
        {primaryTabs.map((item) => {
          const Icon = item.icon;
          const active = isNavItemActive(pathname, item);
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-[48px] min-w-[56px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-colors",
                active ? "text-[#0D9488] font-bold" : "text-[#475569] hover:text-[#0F172A]"
              )}
            >
              <Icon className={cn("h-5 w-5", active ? "text-[#0D9488]" : "text-[#475569]")} />
              <span className="truncate max-w-[68px]">{item.shortLabel}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="المزيد من القوائم"
          className={cn(
            "flex min-h-[48px] min-w-[56px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-colors cursor-pointer",
            drawerOpen ? "text-[#0D9488] font-bold" : "text-[#475569] hover:text-[#0F172A]"
          )}
        >
          <Menu className="h-5 w-5" />
          <span>المزيد</span>
        </button>
      </nav>

      {/* Accessible RTL Right-Side Drawer (slides from right-0, Escape-closable) */}
      <DialogPrimitive.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[2px] md:hidden" />
          <DialogPrimitive.Content
            dir="rtl"
            aria-label="القائمة الجانبية"
            className="fixed inset-y-0 right-0 z-50 flex w-[280px] max-w-[85vw] flex-col bg-white border-s border-[#E2E8F0] shadow-2xl outline-none md:hidden"
          >
            <DialogPrimitive.Title className="sr-only">
              القائمة الرئيسية
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">
              التنقل بين أقسام ومساحات عمل منصة فولنثيوس
            </DialogPrimitive.Description>

            {/* Drawer Header */}
            <div className="flex h-16 items-center justify-between px-4 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2.5">
                <Image
                  src="/assets/logo.png"
                  alt="شعار فولنثيوس"
                  width={32}
                  height={32}
                  className="h-8 w-8 object-contain"
                />
                <div className="flex flex-col">
                  <span className="font-bold text-sm text-[#0F172A]">فولنثيوس</span>
                  <span className="text-[11px] text-[#0D9488] font-semibold">
                    {getRoleLabelArabic(currentRole)}
                  </span>
                </div>
              </div>

              <DialogPrimitive.Close
                aria-label="إغلاق القائمة"
                className="flex h-11 w-11 items-center justify-center rounded-xl text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] transition-colors"
              >
                <X className="h-5 w-5" />
              </DialogPrimitive.Close>
            </div>

            {/* Drawer Links */}
            <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
              {sections.map((section) => (
                <div key={section.title} className="space-y-1">
                  <h4 className="px-3 text-[11px] font-bold text-[#475569] mb-1.5">
                    {section.title}
                  </h4>
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const active = isNavItemActive(pathname, item);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        prefetch={false}
                        onClick={() => setDrawerOpen(false)}
                        className={cn(
                          "flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                          active
                            ? "bg-[#F0FDFA] text-[#0D9488] font-semibold"
                            : "text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0",
                            active ? "text-[#0D9488]" : "text-[#475569]"
                          )}
                        />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              ))}
            </div>

            {/* Drawer User Footer */}
            <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2">
              <div className="px-2 py-1">
                <p className="text-xs font-bold text-[#0F172A] truncate">
                  {user.name || "عضو الفريق"}
                </p>
                <p className="text-[11px] text-[#475569] truncate">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  signOut({ callbackUrl: "/login" });
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>تسجيل الخروج</span>
              </button>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  );
}
