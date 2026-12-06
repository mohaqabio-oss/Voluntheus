"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  getNavigationSections,
  isNavItemActive,
  type RoleView,
} from "./nav-config";

export type { RoleView };

interface SidebarProps {
  currentRole: RoleView;
  collapsed: boolean;
  onToggleCollapse?: () => void;
  hideCollapseToggle?: boolean;
}

export function Sidebar({
  currentRole,
  collapsed,
  onToggleCollapse,
  hideCollapseToggle = false,
}: SidebarProps) {
  const pathname = usePathname();
  const navSections = getNavigationSections(currentRole);

  return (
    <aside
      dir="rtl"
      aria-label="القائمة الرئيسية"
      className={cn(
        "relative flex h-full flex-col bg-white text-[#0F172A] transition-all duration-200 ease-out border-e border-[#E2E8F0] z-30 select-none text-start shrink-0",
        collapsed ? "w-[72px]" : "w-[240px]"
      )}
    >
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between px-3.5 border-b border-[#E2E8F0] bg-white">
        <Link
          href="/dashboard"
          prefetch={false}
          className={cn(
            "flex items-center gap-2.5 overflow-hidden group min-h-[44px]",
            collapsed && "mx-auto"
          )}
          title="فولنثيوس"
        >
          <Image
            src="/assets/logo.png"
            alt="شعار فولنثيوس"
            width={34}
            height={34}
            className="h-8 w-8 shrink-0 object-contain transition-transform group-hover:scale-105"
            priority
          />
          {!collapsed && (
            <div className="flex flex-col min-w-0">
              <span className="font-bold tracking-tight text-[#0F172A] truncate text-base leading-tight">
                فولنثيوس
              </span>
              <span className="text-[11px] text-[#475569] truncate">
                إدارة الفرق والأثر
              </span>
            </div>
          )}
        </Link>

        {!hideCollapseToggle && onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] transition-colors cursor-pointer"
            title={collapsed ? "توسيع القائمة" : "طي القائمة"}
            aria-label={collapsed ? "توسيع القائمة" : "طي القائمة"}
          >
            {collapsed ? (
              <ChevronLeft className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto py-4 px-2.5 space-y-6 scrollbar-thin">
        {navSections.map((section) => (
          <div key={section.title} className="space-y-1">
            {!collapsed && (
              <h4 className="px-3 text-[11px] font-bold text-[#475569] mb-2">
                {section.title}
              </h4>
            )}
            <nav className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = isNavItemActive(pathname, item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={false}
                    title={collapsed ? item.label : undefined}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex min-h-[44px] items-center gap-3 rounded-xl text-sm font-medium transition-colors group relative",
                      collapsed ? "justify-center px-2" : "px-3 py-2.5",
                      isActive
                        ? "bg-[#F0FDFA] text-[#0D9488] font-semibold"
                        : "text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                    )}
                  >
                    {isActive && (
                      <span className="absolute start-0 top-2 bottom-2 w-1 rounded-e-full bg-[#0D9488]" />
                    )}

                    <Icon
                      className={cn(
                        "h-[18px] w-[18px] shrink-0 transition-colors",
                        isActive
                          ? "text-[#0D9488]"
                          : "text-[#475569] group-hover:text-[#0F172A]"
                      )}
                    />
                    {!collapsed && <span className="truncate flex-1">{item.label}</span>}
                  </Link>
                );
              })}
            </nav>
          </div>
        ))}
      </div>

      {/* Footer Status */}
      <div className="p-3 border-t border-[#E2E8F0] bg-[#F8FAFC] text-xs text-[#475569]">
        <div
          className={cn(
            "flex items-center gap-2.5",
            collapsed && "justify-center"
          )}
          title={collapsed ? "النظام متصل بنشاط" : undefined}
        >
          <span className="h-2 w-2 rounded-full bg-[#0D9488] ring-4 ring-[#0D9488]/15 shrink-0" />
          {!collapsed && (
            <div className="flex flex-col min-w-0">
              <span className="text-[#0F172A] font-semibold truncate text-xs">
                النظام متصل بنشاط
              </span>
              <span className="text-[11px] text-[#475569]">الإصدار التنفيذي ٢.٠</span>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
