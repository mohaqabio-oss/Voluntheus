import React from "react";
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  ListChecks,
} from "lucide-react";
import {
  getDeliverableCategoryLabelAr,
  getDeliverableCategoryStyle,
  type DeliverableLinkItem,
  type TaskChecklistItem,
} from "@/lib/task-deliverables";
import { cn } from "@/lib/utils";

export function DeliverableLinksList({
  links,
  compact = false,
}: {
  links: DeliverableLinkItem[];
  compact?: boolean;
}) {
  if (!links || links.length === 0) return null;

  return (
    <div className={cn("space-y-2", compact && "space-y-1.5")}>
      {links.map((link, idx) => {
        let host = "";
        try {
          host = new URL(link.url).hostname.replace(/^www\./, "");
        } catch {}

        return (
          <a
            key={`${link.url}-${idx}`}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "flex items-center justify-between gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#0D9488] hover:bg-[#F0FDFA] transition-colors",
              compact ? "px-2.5 py-1.5" : "px-3 py-2.5"
            )}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={cn(
                  "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold",
                  getDeliverableCategoryStyle(link.category)
                )}
              >
                {getDeliverableCategoryLabelAr(link.category)}
              </span>
              <span className="text-xs font-bold text-[#0F172A] truncate">
                {link.label}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 text-[11px] font-semibold text-[#0D9488]">
              {!compact && host && (
                <span dir="ltr" className="hidden sm:inline text-[#64748B]">
                  {host}
                </span>
              )}
              <ExternalLink className="h-3.5 w-3.5" />
            </div>
          </a>
        );
      })}
    </div>
  );
}

export function StructuredReportBox({
  report,
}: {
  report?: string | null;
}) {
  if (!report || !report.trim()) return null;

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-1.5">
      <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#475569]">
        <FileText className="h-3.5 w-3.5 text-[#0D9488]" />
        <span>تقرير الإنجاز التفصيلي</span>
      </div>
      <p className="text-xs text-[#0F172A] leading-relaxed whitespace-pre-wrap break-words">
        {report}
      </p>
    </div>
  );
}

export function AcceptanceChecklistDisplay({
  items,
  isSubmittedOrCompleted = false,
}: {
  items: TaskChecklistItem[];
  isSubmittedOrCompleted?: boolean;
}) {
  if (!items || items.length === 0) return null;

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
          <ListChecks className="h-4 w-4 text-[#0D9488]" />
          <span>قائمة معايير القبول</span>
        </div>
        <span className="text-[11px] font-semibold text-[#475569] tabular-nums">
          {items.length} بنود
        </span>
      </div>

      <ul className="space-y-1.5">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs text-[#0F172A]"
          >
            <CheckCircle2
              className={cn(
                "h-4 w-4 shrink-0",
                isSubmittedOrCompleted ? "text-[#0D9488]" : "text-[#94A3B8]"
              )}
            />
            <span>{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
