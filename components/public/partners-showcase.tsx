import React from "react";
import { Building2, ExternalLink, Sparkles } from "lucide-react";
import {
  PARTNER_CATEGORY_LABELS_AR,
  PARTNER_CATEGORY_STYLES,
  type PlatformPartnerItem,
} from "@/lib/site-content-types";

interface PartnersShowcaseProps {
  partners: PlatformPartnerItem[];
  title?: string;
  subtitle?: string;
}

function safeHttpsUrl(raw?: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function PartnersShowcase({
  partners,
  title = "الشركاء والرعاة والجهات الداعمة",
  subtitle = "نعتز بثقة المؤسسات والجهات الراعية والشريكة التي تدعم منظومة العمل التطوعي والعلمي الموثّق.",
}: PartnersShowcaseProps) {
  if (!partners || partners.length === 0) {
    return null;
  }

  return (
    <section
      dir="rtl"
      className="py-16 sm:py-20 bg-[#F8FAFC] border-y border-[#E2E8F0]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-3 py-1 text-xs font-bold text-[#0D9488]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>منظومة الشراكات</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
            {title}
          </h2>
          <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
            {subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {partners.map((partner) => {
            const safeSiteUrl = safeHttpsUrl(partner.websiteUrl);
            const categoryLabel =
              PARTNER_CATEGORY_LABELS_AR[partner.category] || "شريك استراتيجي";
            const categoryStyle =
              PARTNER_CATEGORY_STYLES[partner.category] ||
              PARTNER_CATEGORY_STYLES.PARTNER;

            const cardInner = (
              <div className="h-full bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xs hover:border-[#0D9488]/50 hover:shadow-sm transition-all flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="h-14 w-14 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-center overflow-hidden shrink-0 p-1.5">
                      {partner.logoUrl ? (
                        <img
                          src={partner.logoUrl}
                          alt={partner.name}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <Building2 className="h-6 w-6 text-[#0D9488]" />
                      )}
                    </div>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${categoryStyle}`}
                    >
                      {categoryLabel}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-sm font-bold text-[#0F172A] leading-snug">
                      {partner.name}
                    </h3>
                    {partner.description && (
                      <p className="text-xs text-[#475569] leading-relaxed line-clamp-3">
                        {partner.description}
                      </p>
                    )}
                  </div>
                </div>

                {safeSiteUrl && (
                  <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-[11px] font-semibold text-[#0D9488]">
                    <span>زيارة الموقع</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </div>
                )}
              </div>
            );

            if (safeSiteUrl) {
              return (
                <a
                  key={partner.id}
                  href={safeSiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block h-full focus:outline-none focus:ring-2 focus:ring-[#0D9488] rounded-2xl"
                >
                  {cardInner}
                </a>
              );
            }

            return (
              <div key={partner.id} className="h-full">
                {cardInner}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
