import React from "react";
import type { Metadata } from "next";
import { getMasterAdminSettings } from "@/lib/actions/settings";
import { getCachedSiteContent } from "@/lib/server/site-content-cache";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";

export const metadata: Metadata = {
  title: "Terms of Use | Voluntheus",
  description: "Terms and conditions of participation in the Voluntheus volunteer and portfolio network.",
};

export default async function TermsPage() {
  const [res, siteContent] = await Promise.all([
    getMasterAdminSettings(),
    getCachedSiteContent(),
  ]);
  const settings = res.data;

  const defaultContent = `
### 1. Platform Overview
Voluntheus provides volunteer coordination, hour tracking, dispute mediation, and verified portfolio generation services.

### 2. Volunteer Verification & Accuracy
Volunteers agree to log truthful hours and accurate work proofs (links, documents, images). Team administrators reserve the right to audit and adjust hours prior to verification.

### 3. Public Portfolios & Disclosures
By marking deliverables for public portfolio showcase, volunteers grant permission for public verification display of completed work items and accumulated hours.

### 4. Dispute Resolution
Any hour disputes raised by volunteers or administrators are handled directly within the platform's mediation mechanism. Decisions rendered by accredited team coordinators are final.
  `;

  return (
    <div className="min-h-screen bg-brand-bg flex flex-col justify-between">
      <PublicHeader />

      <main className="flex-1 py-12 px-4 md:px-8">
        <div className="mx-auto max-w-4xl bg-white rounded-3xl border border-slate-200 shadow-sm p-6 md:p-12 space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <span className="text-[11px] font-bold uppercase tracking-wider text-brand-orange font-mono">
              Legal Agreement
            </span>
            <h1 className="text-2xl md:text-3xl font-bold text-brand-navy tracking-tight mt-1">
              Terms of Use
            </h1>
            <p className="text-xs text-brand-muted mt-1">
              Last updated: {new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}
            </p>
          </div>

          <div className="prose prose-slate max-w-none text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
            {settings?.termsOfUse || defaultContent}
          </div>
        </div>
      </main>

      <PublicFooter footer={siteContent.footer} />
    </div>
  );
}
