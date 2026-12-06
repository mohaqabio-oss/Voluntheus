import React from "react";
import { TopNavbar } from "@/components/layout/top-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { getLandingPageSettings } from "@/lib/actions/landing";

export const dynamic = "force-dynamic";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settingsRes = await getLandingPageSettings();
  const settings = settingsRes.data;

  return (
    <div className="flex min-h-screen flex-col bg-brand-bg text-brand-dark">
      <TopNavbar
        customShortcutUrl={settings.customShortcutUrl || ""}
        customShortcutText={settings.customShortcutText || ""}
      />
      <main className="flex-1">{children}</main>
      <PublicFooter />
    </div>
  );
}
