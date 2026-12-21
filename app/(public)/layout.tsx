import React from "react";
import { TopNavbar } from "@/components/layout/top-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { getLandingPageSettings } from "@/lib/actions/landing";
import { getCachedSiteContent } from "@/lib/server/site-content-cache";

export const revalidate = 300;

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settingsRes, siteContent] = await Promise.all([
    getLandingPageSettings(),
    getCachedSiteContent(),
  ]);
  const settings = settingsRes.data;

  return (
    <div className="flex min-h-screen flex-col bg-brand-bg text-brand-dark">
      <TopNavbar
        customShortcutUrl={settings.customShortcutUrl || ""}
        customShortcutText={settings.customShortcutText || ""}
      />
      <main className="flex-1">{children}</main>
      <PublicFooter footer={siteContent.footer} />
    </div>
  );
}
