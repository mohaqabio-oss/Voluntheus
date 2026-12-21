import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Mail, MapPin, ShieldCheck, ExternalLink } from "lucide-react";
import {
  DEFAULT_SITE_CONTENT,
  SOCIAL_PLATFORM_LABELS_AR,
  type SiteFooterContent,
} from "@/lib/site-content-types";

interface PublicFooterProps {
  footer?: SiteFooterContent;
}

function getSafeFooterHref(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function PublicFooter({ footer }: PublicFooterProps) {
  const data = footer ?? DEFAULT_SITE_CONTENT.footer;
  const currentYear = String(new Date().getFullYear());
  const copyrightLine = data.copyrightText.includes("{year}")
    ? data.copyrightText.replace("{year}", currentYear)
    : data.copyrightText;

  return (
    <footer
      dir="rtl"
      className="public-footer border-t border-[#E2E8F0] bg-white py-12 px-4 md:px-8 text-xs text-[#475569]"
    >
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
          {/* Brand & Info */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Image
                src="/assets/logo.png"
                alt={data.brandName}
                width={32}
                height={32}
                className="h-8 w-8 object-contain"
              />
              <span className="font-bold text-[#0F172A] text-base">
                {data.brandName}
              </span>
            </div>
            {data.tagline && (
              <p className="text-xs text-[#475569] leading-relaxed max-w-xs">
                {data.tagline}
              </p>
            )}
            <div className="space-y-1.5 pt-1">
              {data.officialAddress && (
                <div className="flex items-center gap-2 text-[11px] text-[#475569]">
                  <MapPin className="h-3.5 w-3.5 text-[#0D9488] shrink-0" />
                  <span>{data.officialAddress}</span>
                </div>
              )}
              {data.contactEmail && (
                <a
                  href={`mailto:${data.contactEmail}`}
                  dir="ltr"
                  className="inline-flex items-center gap-2 text-[11px] text-[#0D9488] hover:underline font-medium"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0" />
                  <span>{data.contactEmail}</span>
                </a>
              )}
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-[#0F172A]">روابط سريعة</h3>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
              {data.quickLinks.map((item, idx) => {
                const safeHref = getSafeFooterHref(item.href);
                if (!safeHref) return null;
                const isExternal = safeHref.startsWith("https://");
                if (isExternal) {
                  return (
                    <a
                      key={`${item.label}-${idx}`}
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#0D9488] transition-colors font-medium inline-flex items-center gap-1"
                    >
                      <span>{item.label}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  );
                }
                return (
                  <Link
                    key={`${item.label}-${idx}`}
                    href={safeHref}
                    prefetch={false}
                    className="hover:text-[#0D9488] transition-colors font-medium"
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Social Links */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-[#0F172A]">تواصل معنا</h3>
            <div className="flex flex-wrap gap-2">
              {data.socialLinks.map((link, idx) => {
                const safeUrl = getSafeFooterHref(link.url);
                if (!safeUrl || !safeUrl.startsWith("https://")) return null;
                const platformName =
                  SOCIAL_PLATFORM_LABELS_AR[link.platform] || "رابط";
                return (
                  <a
                    key={`${link.platform}-${idx}`}
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-[11px] font-semibold text-[#0F172A] hover:border-[#0D9488] hover:text-[#0D9488] transition-colors"
                    title={platformName}
                  >
                    <span dir="ltr">{link.label}</span>
                    <ExternalLink className="h-3 w-3 text-[#0D9488]" />
                  </a>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="border-t border-[#E2E8F0] pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-[11px] text-[#475569] text-center sm:text-start">
            {copyrightLine}
          </p>
          <Link
            href="/admin-login"
            prefetch={false}
            className="text-[11px] text-[#64748B] hover:text-[#0D9488] transition-colors inline-flex items-center gap-1"
            title="بوابة إدارة النظام العامة"
          >
            <ShieldCheck className="h-3 w-3" />
            <span>دخول إدارة النظام</span>
          </Link>
        </div>
      </div>
    </footer>
  );
}
