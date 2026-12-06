"use client";

import React, { createContext, useContext, useState } from "react";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { MobileNav } from "./mobile-nav";
import type { InitialShellContext, RoleView } from "./nav-config";

interface RoleContextType {
  currentRole: RoleView;
  setCurrentRole: (role: RoleView) => void;
}

const RoleContext = createContext<RoleContextType>({
  currentRole: "VOLUNTEER",
  setCurrentRole: () => {},
});

export const useRole = () => useContext(RoleContext);

interface AppShellProps {
  children: React.ReactNode;
  initialContext: InitialShellContext;
}

export function AppShell({ children, initialContext }: AppShellProps) {
  // Initialized directly from server-verified session context: zero role-flash!
  const [currentRole, setCurrentRole] = useState<RoleView>(initialContext.role);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);

  return (
    <RoleContext.Provider value={{ currentRole, setCurrentRole }}>
      <div
        dir="rtl"
        className="flex h-screen w-full overflow-hidden bg-[#F8FAFC] text-[#0F172A]"
      >
        {/* Desktop Sidebar (>= 1024px): 240px collapsible to 72px */}
        <div className="hidden lg:flex shrink-0">
          <Sidebar
            currentRole={currentRole}
            collapsed={desktopCollapsed}
            onToggleCollapse={() => setDesktopCollapsed((prev) => !prev)}
          />
        </div>

        {/* Tablet Icon Rail (768px - 1023px): Fixed 72px collapsed rail with tooltips */}
        <div className="hidden md:flex lg:hidden shrink-0">
          <Sidebar
            currentRole={currentRole}
            collapsed={true}
            hideCollapseToggle={true}
          />
        </div>

        {/* Main Workspace Area */}
        <div className="flex flex-1 flex-col min-w-0 overflow-hidden bg-[#F8FAFC]">
          <Topbar
            currentRole={currentRole}
            user={initialContext.user}
            activeTeam={initialContext.activeTeam}
            teams={initialContext.teams}
          />

          <main className="flex-1 overflow-y-auto px-4 pt-5 pb-24 md:px-6 md:py-7 lg:px-8 scrollbar-thin">
            <div className="mx-auto max-w-7xl">{children}</div>
          </main>
        </div>

        {/* Mobile Bottom Navigation + RTL Right-Side Drawer (< 768px) */}
        <MobileNav currentRole={currentRole} user={initialContext.user} />
      </div>
    </RoleContext.Provider>
  );
}
