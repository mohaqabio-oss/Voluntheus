"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Inbox,
  User,
  Lock,
  Trash2,
  Calendar,
  ExternalLink,
  MessageSquare,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
} from "lucide-react";
import { deletePlatformFeedback } from "@/lib/actions/feedback";

interface FeedbackItem {
  id: string;
  message: string;
  isAnonymous: boolean;
  userId: string | null;
  createdAt: string | Date;
  user: {
    id: string;
    name: string | null;
    email: string;
    avatarUrl: string | null;
    portfolioSlug: string | null;
  } | null;
}

export function InboxClient({ initialFeedbacks }: { initialFeedbacks: FeedbackItem[] }) {
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>(initialFeedbacks);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"ALL" | "ANONYMOUS" | "NAMED">("ALL");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [messageNotice, setMessageNotice] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    if (!confirm("هل أنت متأكد من رغبتك بحذف هذه الرسالة؟")) return;
    setDeletingId(id);
    try {
      const res = await deletePlatformFeedback(id);
      if (res.success) {
        setFeedbacks((prev) => prev.filter((f) => f.id !== id));
        setMessageNotice("تم حذف الرسالة بنجاح.");
        setTimeout(() => setMessageNotice(null), 3000);
      }
    } catch {
      alert("تعذر حذف الرسالة.");
    } finally {
      setDeletingId(null);
    }
  };

  const filtered = feedbacks.filter((item) => {
    if (filterType === "ANONYMOUS" && !item.isAnonymous) return false;
    if (filterType === "NAMED" && item.isAnonymous) return false;
    if (!searchQuery.trim()) return true;

    const query = searchQuery.toLowerCase();
    const textMatch = item.message.toLowerCase().includes(query);
    const userMatch =
      item.user?.name?.toLowerCase().includes(query) ||
      item.user?.email?.toLowerCase().includes(query);
    return textMatch || userMatch;
  });

  const totalCount = feedbacks.length;
  const anonCount = feedbacks.filter((f) => f.isAnonymous).length;
  const namedCount = totalCount - anonCount;

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header Banner */}
      <div className="bg-gradient-to-l from-slate-900 via-brand-navy to-slate-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden border border-slate-800">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-500/20 border border-orange-400/30 text-orange-300 text-xs font-bold">
              <Inbox className="h-3.5 w-3.5" />
              <span>صندوق الوارد الحصري للإدارة العليا</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              مقترحات وملاحظات المنصة (Platform Feedback)
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
              جميع الآراء، التقارير التقنية، واقتراحات التطوير المرسلة من زوار المنظمة وأعضاء الفرق الميدانية.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-4 py-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 text-center min-w-[90px]">
              <span className="text-[10px] text-slate-300 font-bold block">إجمالي الوارد</span>
              <span className="text-2xl font-black text-amber-400 font-mono">{totalCount}</span>
            </div>
            <div className="px-4 py-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 text-center min-w-[90px]">
              <span className="text-[10px] text-slate-300 font-bold block">معلنة الهوية</span>
              <span className="text-2xl font-black text-emerald-400 font-mono">{namedCount}</span>
            </div>
            <div className="px-4 py-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 text-center min-w-[90px]">
              <span className="text-[10px] text-slate-300 font-bold block">مجهولة</span>
              <span className="text-2xl font-black text-slate-300 font-mono">{anonCount}</span>
            </div>
          </div>
        </div>
      </div>

      {messageNotice && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{messageNotice}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Search className="h-4 w-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث في الرسائل أو أسماء المرسلين..."
            className="block w-full pl-9 pr-3.5 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button
            type="button"
            onClick={() => setFilterType("ALL")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              filterType === "ALL"
                ? "bg-brand-navy text-white shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
            }`}
          >
            الكل ({totalCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterType("NAMED")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              filterType === "NAMED"
                ? "bg-brand-navy text-white shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
            }`}
          >
            معلنة الهوية ({namedCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterType("ANONYMOUS")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              filterType === "ANONYMOUS"
                ? "bg-brand-navy text-white shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
            }`}
          >
            مجهولة ({anonCount})
          </button>
        </div>
      </div>

      {/* Feedbacks Feed */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-12 text-center text-xs text-slate-400 space-y-2">
          <Inbox className="h-8 w-8 mx-auto text-slate-300" />
          <p>لا توجد رسائل واردة تطابق البحث في صندوق المقترحات.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filtered.map((item) => {
            const isAnon = item.isAnonymous || !item.user;
            const dateStr = new Date(item.createdAt).toLocaleString("ar-EG", {
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            });

            return (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4 hover:border-slate-300 transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="flex items-center gap-3">
                    {isAnon ? (
                      <div className="h-10 w-10 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center justify-center font-bold">
                        <Lock className="h-4 w-4" />
                      </div>
                    ) : item.user?.avatarUrl ? (
                      <img
                        src={item.user.avatarUrl}
                        alt={item.user.name || "User"}
                        className="h-10 w-10 rounded-2xl object-cover ring-1 ring-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-2xl bg-brand-navy text-white flex items-center justify-center font-bold text-xs shrink-0">
                        {(item.user?.name || "U").substring(0, 2).toUpperCase()}
                      </div>
                    )}

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-white text-sm">
                          {isAnon ? "مرسل بهوية مجهولة" : item.user?.name || "مستخدم مسجل"}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isAnon
                              ? "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                              : "bg-orange-50 dark:bg-orange-950 text-brand-orange border border-orange-200 dark:border-orange-800"
                          }`}
                        >
                          {isAnon ? "مجهول الهوية" : "عضو موثق"}
                        </span>
                      </div>
                      {!isAnon && item.user?.email && (
                        <span className="text-xs text-slate-400 font-mono block">
                          {item.user.email}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <span className="text-[11px] text-slate-400 font-mono flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      <span>{dateStr}</span>
                    </span>

                    {!isAnon && item.user?.portfolioSlug && (
                      <Link
                        href={`/p/${item.user.portfolioSlug}`}
                        target="_blank"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-brand-orange hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        title="عرض جواز المتطوع"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    )}

                    <button
                      type="button"
                      disabled={deletingId === item.id}
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors disabled:opacity-50"
                      title="حذف الرسالة"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Message Body */}
                <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed bg-slate-50/70 dark:bg-slate-800/40 p-4 rounded-2xl whitespace-pre-wrap">
                  {item.message}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
