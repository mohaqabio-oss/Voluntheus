"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Lightbulb,
  Phone,
  Send,
  CheckCircle2,
  Clock,
  User,
  ExternalLink,
  Search,
  MessageSquare,
  ShieldCheck,
  Building2,
  Copy,
  Check,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { getWorkspaceContext } from "@/lib/actions/teams";
import { getProposalsForTeam, updateProposalStatus } from "@/lib/actions/proposals";
import { useDebounce } from "@/hooks/use-debounce";
import { isAdminTeamRole } from "@/lib/team-permissions";

export default function ProposalsInboxPage() {
  const { data: session } = useSession();
  const [proposals, setProposals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [team, setTeam] = useState<{ id: string; name: string } | null>(null);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PENDING" | "REVIEWED">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 300);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const contextRes = await getWorkspaceContext(session?.user?.activeTeamId ?? undefined);
      const teamId = contextRes.success ? contextRes.data?.team?.id : undefined;
      const teamName = contextRes.success ? contextRes.data?.team?.name || "" : "";

      if (teamId) {
        setTeam({ id: teamId, name: teamName || "فريقك الحالي" });
        const res = await getProposalsForTeam(teamId);
        if (res.success && res.data) {
          setProposals(res.data);
        }
      }
    } catch (err) {
      console.error("Failed to load proposals:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [session]);

  const handleToggleStatus = async (proposalId: string, currentStatus: string) => {
    const nextStatus = currentStatus === "PENDING" ? "REVIEWED" : "PENDING";
    try {
      const res = await updateProposalStatus(proposalId, nextStatus);
      if (res.success) {
        setProposals((prev) =>
          prev.map((p) => (p.id === proposalId ? { ...p, status: nextStatus } : p))
        );
      }
    } catch (err) {
      console.error("Failed to update status:", err);
    }
  };

  const handleCopyContact = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getCleanContactUrl = (contact: string) => {
    const clean = contact.replace(/\s+/g, "");
    if (clean.startsWith("@")) {
      return `https://t.me/${clean.substring(1)}`;
    }
    if (/^\+?[0-9]{7,15}$/.test(clean.replace(/[+\-\(\)]/g, ""))) {
      const digits = clean.replace(/[^0-9]/g, "");
      return `https://wa.me/${digits}`;
    }
    return null;
  };

  const filteredProposals = proposals.filter((p) => {
    const matchesStatus = statusFilter === "ALL" || p.status === statusFilter;
    const matchesSearch =
      !debouncedSearch ||
      p.title.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      p.description.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      (p.senderUser?.name && p.senderUser.name.toLowerCase().includes(debouncedSearch.toLowerCase())) ||
      p.externalContact.toLowerCase().includes(debouncedSearch.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const isAuthorized =
    session?.user?.globalRole === "MASTER_ADMIN" ||
    isAdminTeamRole(session?.user?.activeTeamRole);

  if (!loading && !isAuthorized) {
    return (
      <div dir="rtl" className="p-8 max-w-2xl mx-auto text-center space-y-4">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
          <Lightbulb className="h-8 w-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          صلاحية وصول مقتصرة على الإدارة
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          هذا القسم مخصص لقيادة الفرق والمنظمات لاستعراض ودراسة مقترحات ومبادرات الأعضاء.
        </p>
        <div className="pt-2">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-orange text-white text-xs font-bold hover:bg-brand-orange-hover transition-all"
          >
            <span>العودة إلى لوحة التحكم</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="space-y-8 p-4 md:p-8 max-w-7xl mx-auto text-start">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shadow-xs">
              <Lightbulb className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                صندوق مقترحات الخبراء والأعضاء (B2C)
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                استعراض الأفكار والمبادرات المقترحة من الأعضاء المتخصصين والتواصل المباشر معهم
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">
            إجمالي المقترحات: {proposals.length}
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Status Filter Pills */}
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 w-fit">
          <button
            onClick={() => setStatusFilter("ALL")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              statusFilter === "ALL"
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            الكل ({proposals.length})
          </button>
          <button
            onClick={() => setStatusFilter("PENDING")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              statusFilter === "PENDING"
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            قيد الانتظار ({proposals.filter((p) => p.status === "PENDING").length})
          </button>
          <button
            onClick={() => setStatusFilter("REVIEWED")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              statusFilter === "REVIEWED"
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            تمت المراجعة ({proposals.filter((p) => p.status === "REVIEWED").length})
          </button>
        </div>

        {/* Search Box */}
        <div className="relative w-full sm:w-72">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث بالعنوان، التفاصيل، أو اسم العضو..."
            className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-amber-500 ps-9"
          />
          <Search className="absolute start-3 top-2.5 h-4 w-4 text-slate-400 pointer-events-none" />
        </div>
      </div>

      {/* Proposals Feed */}
      {loading ? (
        <div className="py-20 text-center text-xs text-slate-400">
          جاري استرجاع مقترحات الأعضاء والخبراء...
        </div>
      ) : filteredProposals.length === 0 ? (
        <div className="py-16 px-4 text-center rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400">
            <Lightbulb className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
            لا توجد مقترحات واردة مطابقة
          </h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            ستظهر هنا المقترحات والأفكار التطوعية التخصصية المقدمة من الأفراد والخبراء عبر الملف التعريفي لفريقك.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredProposals.map((item) => {
            const contactUrl = getCleanContactUrl(item.externalContact);
            const isReviewed = item.status === "REVIEWED";

            return (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-5 text-start hover:border-amber-500/30 transition-all"
              >
                {/* Header: Sender info & status */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div className="flex items-center gap-3">
                    {item.senderUser?.avatarUrl ? (
                      <img
                        src={item.senderUser.avatarUrl}
                        alt={item.senderUser.name || "Member"}
                        className="h-10 w-10 rounded-2xl object-cover ring-1 ring-slate-200 dark:ring-slate-700"
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 font-bold text-sm">
                        <User className="h-5 w-5" />
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                          {item.senderUser?.name || "عضو متخصص"}
                        </h4>
                        {item.senderUser?.portfolioSlug && (
                          <Link
                            href={`/p/${item.senderUser.portfolioSlug}`}
                            target="_blank"
                            className="text-[10px] text-orange-600 dark:text-orange-400 hover:underline inline-flex items-center gap-0.5 font-mono"
                          >
                            <span>الجواز التطوعي</span>
                            <ExternalLink className="h-2.5 w-2.5" />
                          </Link>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400 block font-mono">
                        {item.senderUser?.headline || item.senderUser?.email || "عضو مساهم"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-[10px] text-slate-400 font-mono">
                      {new Date(item.createdAt).toLocaleDateString("ar-SA")}
                    </span>

                    <button
                      onClick={() => handleToggleStatus(item.id, item.status)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                        isReviewed
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                          : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 hover:bg-amber-500/20"
                      }`}
                      title={isReviewed ? "انقر للإعادة إلى قيد الانتظار" : "انقر لتحديده كمراجع"}
                    >
                      {isReviewed ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>تمت المراجعة</span>
                        </>
                      ) : (
                        <>
                          <Clock className="h-3.5 w-3.5" />
                          <span>قيد الانتظار (تحديد كمراجع)</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Proposal Body */}
                <div className="space-y-2">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                    {item.description}
                  </p>
                </div>

                {/* External Contact Strip */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/40 p-3.5 rounded-2xl">
                  <div className="flex items-center gap-2 text-xs">
                    <Phone className="h-4 w-4 text-amber-500 shrink-0" />
                    <span className="text-slate-500 dark:text-slate-400 font-medium">
                      وسيلة التواصل الخارجي للتنسيق المباشر:
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white font-mono" dir="ltr">
                      {item.externalContact}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleCopyContact(item.externalContact, item.id)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                          <span>تم النسخ</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>نسخ</span>
                        </>
                      )}
                    </button>

                    {contactUrl && (
                      <a
                        href={contactUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white shadow-xs hover:bg-emerald-500 transition-colors"
                      >
                        <Send className="h-3 w-3" />
                        <span>فتح المحادثة الخارجية</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
