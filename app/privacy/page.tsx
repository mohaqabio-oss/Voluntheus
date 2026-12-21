import React from "react";
import type { Metadata } from "next";
import { getMasterAdminSettings } from "@/lib/actions/settings";
import { getCachedSiteContent } from "@/lib/server/site-content-cache";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";

export const metadata: Metadata = {
  title: "Privacy Policy | Voluntheus",
  description: "Privacy policy and data governance practices at Voluntheus.",
};

export default async function PrivacyPage() {
  const [res, siteContent] = await Promise.all([
    getMasterAdminSettings(),
    getCachedSiteContent(),
  ]);
  const settings = res.data;

  const defaultContent = `
### 1. Information We Collect
We collect account details (name, email address), Telegram chat identifiers when linked for notification routing, and volunteer activity records (hours logged, deliverables, work links).

### 2. How Information Is Used
- To authenticate volunteers and organizational administrators.
- To route automated dispatch notifications for task assignments, submissions, and hour approvals.
- To power the public volunteer portfolio at your chosen URL slug when public visibility is toggled on.

### 3. Public vs. Private Data
- **Public**: Your public portfolio slug, headline, bio, endorsed skills, and approved deliverables marked for showcase.
- **Private**: Contact details, passwords, unapproved draft submissions, and private internal discussions are strictly protected.

### 4. Data Security
All verified hours and digital certificates are cryptographically stamped with SHA-256 integrity hashes to prevent tampering.
  `;

  return (
    <div className="min-h-screen bg-brand-bg flex flex-col justify-between">
      <PublicHeader />

      <main className="flex-1 py-12 px-4 md:px-8">
        <div className="mx-auto max-w-4xl bg-white rounded-3xl border border-slate-200 shadow-sm p-6 md:p-12 space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <span className="text-[11px] font-bold uppercase tracking-wider text-brand-orange font-mono">
              Data Governance
            </span>
            <h1 className="text-2xl md:text-3xl font-bold text-brand-navy tracking-tight mt-1">
              Privacy Policy
            </h1>
            <p className="text-xs text-brand-muted mt-1">
              Last updated: {new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}
            </p>
          </div>

          <div className="prose prose-slate max-w-none text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
            {settings?.privacyPolicy || defaultContent}
          </div>
        </div>
      </main>

      <PublicFooter footer={siteContent.footer} />
    </div>
  );
}
