import React from "react";
import {
  Award,
  Calendar,
  Clock,
  ExternalLink,
  HeartHandshake,
  Mail,
  Phone,
  Trophy,
} from "lucide-react";
import { PlatformIcon } from "@/components/profile/platform-icon";
import {
  ENTRY_TYPE_META,
  type ProfileEntryDTO,
  type ProfileEntryTypeValue,
  type ProfileLinkDTO,
} from "@/lib/profile-platforms";

function renderEntryTypeIcon(type: ProfileEntryTypeValue) {
  switch (type) {
    case "CERTIFICATE":
      return <Award className="h-4 w-4 text-[#0D9488]" />;
    case "COMPETITION":
      return <Trophy className="h-4 w-4 text-amber-600" />;
    case "VOLUNTEERING":
      return <HeartHandshake className="h-4 w-4 text-[#0D9488]" />;
  }
}

function formatArabicPeriod(
  startIso: string | null,
  endIso: string | null,
  isCurrent: boolean
): string | null {
  if (!startIso && !endIso && !isCurrent) return null;
  const fmt = (iso: string) =>
    new Date(iso).toLocaleDateString("ar-EG", {
      year: "numeric",
      month: "short",
    });

  if (startIso && isCurrent) {
    return `${fmt(startIso)} — حتى الآن`;
  }
  if (startIso && endIso) {
    return `${fmt(startIso)} — ${fmt(endIso)}`;
  }
  if (startIso) {
    return fmt(startIso);
  }
  if (endIso) {
    return fmt(endIso);
  }
  return isCurrent ? "مستمر حتى الآن" : null;
}

export function PublicLinksPillBar({
  links,
}: {
  links: ProfileLinkDTO[];
}) {
  if (!links || links.length === 0) return null;

  return (
    <div className="pt-3 border-t border-[#E2E8F0] print:hidden">
      <div className="flex flex-wrap items-center gap-2">
        {links.slice(0, 7).map((link) => (
          <a
            key={link.id}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#F0FDFA] hover:border-[#0D9488] px-3 py-1.5 text-xs font-semibold text-[#0F172A] transition-colors"
          >
            <span className="text-[#0D9488]">
              <PlatformIcon platform={link.platform} className="h-3.5 w-3.5" />
            </span>
            <span>{link.label}</span>
            <ExternalLink className="h-3 w-3 text-[#64748B]" />
          </a>
        ))}
      </div>
    </div>
  );
}

export function PublicContactStrip({
  publicContact,
  fallbackEmail,
}: {
  publicContact: { email: string | null; phone: string | null } | null;
  fallbackEmail?: string | null;
}) {
  const emails: string[] = [];
  if (publicContact?.email) {
    emails.push(publicContact.email);
  }
  if (
    fallbackEmail &&
    !emails.some((e) => e.toLowerCase() === fallbackEmail.toLowerCase())
  ) {
    emails.push(fallbackEmail);
  }
  const phone = publicContact?.phone || null;

  if (emails.length === 0 && !phone) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 pt-1">
      {emails.map((email) => (
        <a
          key={email}
          href={`mailto:${email}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#0D9488] px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] transition-colors"
        >
          <Mail className="h-3.5 w-3.5 text-[#0D9488] shrink-0" />
          <span dir="ltr">{email}</span>
        </a>
      ))}
      {phone && (
        <a
          href={`tel:${phone.replace(/\s+/g, "")}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#0D9488] px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] transition-colors"
        >
          <Phone className="h-3.5 w-3.5 text-[#0D9488] shrink-0" />
          <span dir="ltr">{phone}</span>
        </a>
      )}
    </div>
  );
}

const ORDERED_TYPES: ProfileEntryTypeValue[] = [
  "CERTIFICATE",
  "COMPETITION",
  "VOLUNTEERING",
];

export function PublicAdditionalShowcase({
  entries,
}: {
  entries: ProfileEntryDTO[];
}) {
  if (!entries || entries.length === 0) return null;

  const grouped = ORDERED_TYPES.map((type) => ({
    type,
    meta: ENTRY_TYPE_META[type],
    items: entries.filter((entry) => entry.type === type),
  })).filter((group) => group.items.length > 0);

  if (grouped.length === 0) return null;

  return (
    <section
      dir="rtl"
      className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-xs space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-[#E2E8F0] px-3 py-0.5 text-[11px] font-bold text-[#475569]">
            <span>مُضافة ذاتياً</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-[#0F172A]">
            الشهادات والخبرات الإضافية
          </h2>
          <p className="text-xs text-[#475569]">
            سجل الشهادات الخارجية والمسابقات والخبرات التطوعية المضافة من صاحب
            الملف
          </p>
        </div>
        <span className="text-xs font-semibold text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-1 rounded-full self-start sm:self-auto tabular-nums">
          {entries.length} سجل إضافي
        </span>
      </div>

      <div className="space-y-6">
        {grouped.map((group) => (
          <div key={group.type} className="space-y-3">
            <div className="flex items-center gap-2">
              {renderEntryTypeIcon(group.type)}
              <h3 className="text-sm sm:text-base font-bold text-[#0F172A]">
                {group.meta.sectionTitle}
              </h3>
              <span className="text-[11px] font-semibold text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 rounded-full tabular-nums">
                {group.items.length}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {group.items.map((item) => {
                const period = formatArabicPeriod(
                  item.startDate,
                  item.endDate,
                  item.isCurrent
                );

                return (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:p-5 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="text-sm font-bold text-[#0F172A] break-words">
                            {item.title}
                          </h4>
                          <p className="text-xs font-medium text-[#475569] mt-0.5">
                            {item.organization}
                          </p>
                        </div>
                        {item.badgeOrRank && (
                          <span className="shrink-0 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-2.5 py-0.5 text-[11px] font-bold text-[#0D9488]">
                            {item.badgeOrRank}
                          </span>
                        )}
                      </div>

                      {item.description && (
                        <p className="text-xs text-[#475569] leading-relaxed whitespace-pre-wrap">
                          {item.description}
                        </p>
                      )}
                    </div>

                    {(period ||
                      (typeof item.hours === "number" && item.hours > 0) ||
                      item.credentialUrl) && (
                      <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#475569]">
                        <div className="flex flex-wrap items-center gap-2">
                          {period && (
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3 w-3 text-[#0D9488]" />
                              <span>{period}</span>
                            </span>
                          )}
                          {typeof item.hours === "number" && item.hours > 0 && (
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Clock className="h-3 w-3 text-[#0D9488]" />
                              <span>{item.hours} ساعة</span>
                            </span>
                          )}
                        </div>

                        {item.credentialUrl && (
                          <a
                            href={item.credentialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-bold text-[#0D9488] hover:underline inline-flex items-center gap-1 print:hidden"
                          >
                            <span>التحقق من الشهادة / الرابط</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
