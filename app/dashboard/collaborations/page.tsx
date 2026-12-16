"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Handshake,
  Inbox,
  Send,
  Archive,
  Clock,
  CheckCircle2,
  XCircle,
  FileText,
  ChevronLeft,
  Search,
  Building2,
  Calendar,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { getWorkspaceContext } from "@/lib/actions/teams";
import { getCollaborations } from "@/lib/actions/collaborations";
import { isAdminTeamRole } from "@/lib/team-permissions";

export default function CollaborationsDashboardPage() {
  const { data: session } = useSession();
  const [activeTab, setActiveTab] = useState<"incoming" | "sent" | "archive">("incoming");
  const [loading, setLoading] = useState(true);
  const [team, setTeam] = useState<{ id: string; name: string } | null>(null);
  const [collaborations, setCollaborations] = useState<{
    incoming: any[];
    sent: any[];
    archive: any[];
  }>({
    incoming: [],
    sent: [],
    archive: [],
  });

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        let teamId = session?.user?.activeTeamId ?? undefined;
        let teamName = "";

        const contextRes = await getWorkspaceContext(teamId);
        if (contextRes.success && contextRes.data?.team) {
          teamId = contextRes.data.team.id;
          teamName = contextRes.data.team.name;
        }

        if (teamId) {
          setTeam({ id: teamId, name: teamName || "فريقك الحالي" });
          const res = await getCollaborations(teamId);
          if (res.success && res.data) {
            setCollaborations(res.data);
          }
        }
      } catch (err) {
        console.error("Failed to load collaborations:", err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [session]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-bold border border-amber-500/20">
            <Clock className="h-3.5 w-3.5" />
            <span>بانتظار المراجعة</span>
          </span>
        );
      case "NEGOTIATING":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 text-xs font-bold border border-sky-500/20">
            <FileText className="h-3.5 w-3.5" />
            <span>قيد التفاوض والملاحظات</span>
          </span>
        );
      case "ACTIVE":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold border border-emerald-500/20">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>عقد ساري وموثق</span>
          </span>
        );
      case "COMPLETED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 text-xs font-bold border border-purple-500/20">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>مكتمل ومؤرشف</span>
          </span>
        );
      case "REJECTED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 text-xs font-bold border border-red-500/20">
            <XCircle className="h-3.5 w-3.5" />
            <span>معتذر عنه</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-500/10 text-slate-400 text-xs font-bold">
            {status}
          </span>
        );
    }
  };

  const isAuthorized =
    session?.user?.globalRole === "MASTER_ADMIN" ||
    isAdminTeamRole(session?.user?.activeTeamRole);

  if (!loading && !isAuthorized) {
    return (
      <div dir="rtl" className="p-8 max-w-2xl mx-auto text-center space-y-4">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
          <AlertCircle className="h-8 w-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          صلاحية وصول مقتصرة على الإدارة
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          هذا القسم مخصص لقيادة الفرق والمنظمات لإبرام ومتابعة العقود والتعاونات المؤسسية.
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

  const currentList = collaborations[activeTab];

  return (
    <div dir="rtl" className="space-y-8 p-4 md:p-8 max-w-7xl mx-auto text-start">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20 shadow-xs">
              <Handshake className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                العقود والتعاونات المؤسسية (B2B)
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                إدارة مسودات الاتفاقيات، الشراكات الميدانية، ومذكرات التفاهم المشتركة
              </p>
            </div>
          </div>
        </div>

        <Link
          href="/explore/teams"
          className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-orange-600/20 hover:bg-orange-500 transition-all self-start sm:self-auto"
        >
          <Building2 className="h-4 w-4" />
          <span>استكشاف المنظمات لطلب تعاون</span>
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-1">
        <button
          onClick={() => setActiveTab("incoming")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all ${
            activeTab === "incoming"
              ? "bg-orange-500 text-white shadow-md shadow-orange-500/20"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <Inbox className="h-4 w-4" />
          <span>الطلبات الواردة</span>
          <span
            className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono ${
              activeTab === "incoming" ? "bg-white/20 text-white" : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
            }`}
          >
            {collaborations.incoming.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("sent")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all ${
            activeTab === "sent"
              ? "bg-orange-500 text-white shadow-md shadow-orange-500/20"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <Send className="h-4 w-4" />
          <span>الطلبات الصادرة</span>
          <span
            className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono ${
              activeTab === "sent" ? "bg-white/20 text-white" : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
            }`}
          >
            {collaborations.sent.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("archive")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all ${
            activeTab === "archive"
              ? "bg-orange-500 text-white shadow-md shadow-orange-500/20"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <Archive className="h-4 w-4" />
          <span>الأرشيف والعقود المعتمدة</span>
          <span
            className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono ${
              activeTab === "archive" ? "bg-white/20 text-white" : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
            }`}
          >
            {collaborations.archive.length}
          </span>
        </button>
      </div>

      {/* List */}
      {loading ? (
        <div className="py-20 text-center text-xs text-slate-400">
          جاري تحميل بيانات العقود والشراكات...
        </div>
      ) : currentList.length === 0 ? (
        <div className="py-16 px-4 text-center rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400">
            <Handshake className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
            لا توجد سجلات في هذا القسم حالياً
          </h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            {activeTab === "incoming"
              ? "لم تتلق منظمتك أي عروض تعاون مؤسسية جديدة."
              : activeTab === "sent"
              ? "لم تقم بإرسال أي مسودات شراكة مؤسسية حتى الآن."
              : "لا توجد عقود معتمدة أو مؤرشفة مسجلة في هذا الأرشيف."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {currentList.map((collab) => {
            const isSender = collab.senderTeamId === team?.id;
            const counterparty = isSender ? collab.receiverTeam : collab.senderTeam;

            return (
              <div
                key={collab.id}
                className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs hover:border-orange-500/40 transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  {/* Top Bar: Counterparty & Status */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      {counterparty?.logoUrl ? (
                        <img
                          src={counterparty.logoUrl}
                          alt={counterparty.name}
                          className="h-8 w-8 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-slate-800"
                        />
                      ) : (
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-500/10 text-orange-600 font-bold text-xs">
                          <Building2 className="h-4 w-4" />
                        </div>
                      )}
                      <div>
                        <span className="text-[10px] text-slate-400 block font-mono">
                          {isSender ? "مرسل إلى" : "مقدم من"}
                        </span>
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {counterparty?.name || "منظمة شريكة"}
                        </span>
                      </div>
                    </div>

                    <div>{getStatusBadge(collab.status)}</div>
                  </div>

                  {/* Title & Description */}
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                      {collab.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {collab.description}
                    </p>
                  </div>

                  {/* Metrics Badge */}
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 font-mono">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800">
                      <Calendar className="h-3 w-3 text-orange-500" />
                      <span>
                        {collab.collaborationType === "DURATION"
                          ? `المدة: ${collab.metricValue} أشهر`
                          : `المشاريع: ${collab.metricValue} مبادرات`}
                      </span>
                    </span>
                    <span className="text-slate-400">
                      تحديث: {new Date(collab.updatedAt).toLocaleDateString("ar-SA")}
                    </span>
                  </div>
                </div>

                {/* Bottom Action */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end">
                  <Link
                    href={`/dashboard/collaborations/${collab.id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 dark:text-orange-400 hover:text-orange-500 transition-colors"
                  >
                    <span>استعراض بنود العقد والتفاوض</span>
                    <ChevronLeft className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
