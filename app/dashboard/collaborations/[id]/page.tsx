"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Handshake,
  Printer,
  FileText,
  Calendar,
  Building2,
  CheckCircle2,
  XCircle,
  Clock,
  Send,
  AlertTriangle,
  ArrowRight,
  MessageSquare,
  ShieldCheck,
  Award,
} from "lucide-react";
import { useSession } from "next-auth/react";
import {
  getCollaborationById,
  addCollaborationNegotiation,
  updateCollaborationStatus,
} from "@/lib/actions/collaborations";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function CollaborationDetailPage({ params }: PageProps) {
  const { id } = use(params);
  const router = useRouter();
  const { data: session } = useSession();

  const [collab, setCollab] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Negotiation state
  const [message, setMessage] = useState("");
  const [isObjection, setIsObjection] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const loadData = async () => {
    try {
      const res = await getCollaborationById(id);
      if (res.success && res.data) {
        setCollab(res.data);
      } else {
        setError(res.error || "تعذر العثور على العقد.");
      }
    } catch (err: any) {
      setError(err.message || "حدث خطأ في الاتصال.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    setSendingMessage(true);
    try {
      const res = await addCollaborationNegotiation(id, message, isObjection);
      if (res.success) {
        setMessage("");
        setIsObjection(false);
        await loadData();
      } else {
        alert(res.error || "فشل إرسال الملاحظة.");
      }
    } catch (err: any) {
      alert(err.message || "خطأ أثناء الإرسال.");
    } finally {
      setSendingMessage(false);
    }
  };

  const handleUpdateStatus = async (status: "ACTIVE" | "REJECTED") => {
    const confirmMsg =
      status === "ACTIVE"
        ? "هل أنت متأكد من توقيع واعتماد عقد التعاون رسمياً؟"
        : "هل أنت متأكد من رفض مسودة التعاون هذه؟";

    if (!confirm(confirmMsg)) return;

    setActionLoading(true);
    try {
      const res = await updateCollaborationStatus(id, status);
      if (res.success) {
        await loadData();
      } else {
        alert(res.error || "فشل تحديث حالة العقد.");
      }
    } catch (err: any) {
      alert(err.message || "خطأ أثناء تحديث الحالة.");
    } finally {
      setActionLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="py-24 text-center text-xs text-slate-400">
        جاري تحميل بنود العقد ومسار التفاوض...
      </div>
    );
  }

  if (error || !collab) {
    return (
      <div className="p-8 text-center space-y-4">
        <p className="text-sm font-semibold text-red-500">{error || "العقد غير موجود."}</p>
        <Link
          href="/dashboard/collaborations"
          className="inline-flex items-center gap-2 text-xs text-orange-600 font-bold"
        >
          <ArrowRight className="h-4 w-4" />
          <span>العودة إلى قائمة التعاونات</span>
        </Link>
      </div>
    );
  }

  const isActive = collab.status === "ACTIVE";

  return (
    <div dir="rtl" className="max-w-5xl mx-auto space-y-8 p-4 md:p-8 text-start">
      {/* Top Navigation & Actions (Hidden on Print) */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/collaborations"
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
          >
            <ArrowRight className="h-5 w-5" />
          </Link>
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 block">
              رقم العقد: {collab.id}
            </span>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              {collab.title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isActive ? (
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-orange-600/20 hover:bg-orange-500 transition-all"
            >
              <Printer className="h-4 w-4" />
              <span>طباعة / تصدير العقد (PDF)</span>
            </button>
          ) : (
            <>
              {collab.status !== "REJECTED" && (
                <>
                  <button
                    disabled={actionLoading}
                    onClick={() => handleUpdateStatus("ACTIVE")}
                    className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-500 transition-all disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>توقيع واعتماد العقد رسمياً</span>
                  </button>
                  <button
                    disabled={actionLoading}
                    onClick={() => handleUpdateStatus("REJECTED")}
                    className="flex items-center gap-2 rounded-xl border border-red-300 dark:border-red-800/50 bg-red-50 dark:bg-red-950/30 px-4 py-2 text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-100 transition-all disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" />
                    <span>رفض المسودة</span>
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* FORMAL CONTRACT / MOU DOCUMENT (Printable)                     */}
      {/* ------------------------------------------------------------- */}
      <div
        id="printable-contract-frame"
        className="rounded-3xl border-2 border-slate-900 dark:border-slate-800 bg-white dark:bg-slate-950 p-6 md:p-12 shadow-xl space-y-8 print:border-2 print:border-slate-900 print:bg-white print:text-slate-950 print:p-8 print:w-full print:m-0 print:shadow-none"
      >
        {/* Header Strip: Sender Team Logo (Right), Handshake (Center), Receiver Team Logo (Left) */}
        <div className="flex items-center justify-between gap-4 border-b-2 border-slate-900 pb-6 print:border-slate-900">
          {/* Right Side: Sender Team */}
          <div className="flex items-center gap-3 text-start">
            {collab.senderTeam.logoUrl ? (
              <img
                src={collab.senderTeam.logoUrl}
                alt={collab.senderTeam.name}
                className="h-16 w-16 rounded-2xl object-cover ring-2 ring-slate-200"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-500 text-white font-black text-xl shadow-md">
                <Building2 className="h-8 w-8" />
              </div>
            )}
            <div>
              <span className="text-[10px] font-mono uppercase font-bold tracking-widest text-orange-600 block">
                الطرف الأول
              </span>
              <h3 className="text-base sm:text-lg font-black text-slate-950 dark:text-white print:text-slate-950 tracking-tight">
                {collab.senderTeam.name}
              </h3>
            </div>
          </div>

          {/* Center: Handshake Icon & Formal Title */}
          <div className="text-center space-y-1">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-600 border border-orange-500/20">
              <Handshake className="h-7 w-7 text-orange-600" />
            </div>
            <h2 className="text-lg sm:text-xl font-black text-slate-950 dark:text-white print:text-slate-950 tracking-tight">
              مذكرة تفاهم وتعاون رسمي
            </h2>
            <span className="text-[10px] font-mono font-bold tracking-widest text-slate-400 block uppercase">
              MEMORANDUM OF UNDERSTANDING (B2B)
            </span>
          </div>

          {/* Left Side: Receiver Team */}
          <div className="flex items-center gap-3 text-start flex-row-reverse sm:flex-row">
            <div className="text-end">
              <span className="text-[10px] font-mono uppercase font-bold tracking-widest text-orange-600 block">
                الطرف الثاني
              </span>
              <h3 className="text-base sm:text-lg font-black text-slate-950 dark:text-white print:text-slate-950 tracking-tight">
                {collab.receiverTeam.name}
              </h3>
            </div>
            {collab.receiverTeam.logoUrl ? (
              <img
                src={collab.receiverTeam.logoUrl}
                alt={collab.receiverTeam.name}
                className="h-16 w-16 rounded-2xl object-cover ring-2 ring-slate-200"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800 text-white font-black text-xl shadow-md">
                <Building2 className="h-8 w-8" />
              </div>
            )}
          </div>
        </div>

        {/* Contract Metadata Box */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 print:bg-slate-100 border border-slate-200 dark:border-slate-800 text-xs">
          <div>
            <span className="text-slate-400 font-mono text-[10px] block uppercase">تاريخ التوثيق</span>
            <span className="font-bold text-slate-800 dark:text-slate-200 print:text-slate-900 font-mono">
              {new Date(collab.createdAt).toLocaleDateString("ar-SA")}
            </span>
          </div>
          <div>
            <span className="text-slate-400 font-mono text-[10px] block uppercase">معيار الالتزام</span>
            <span className="font-bold text-slate-800 dark:text-slate-200 print:text-slate-900 font-mono">
              {collab.collaborationType === "DURATION" ? "مدة زمنية محددة" : "عدد مشاريع معتمد"}
            </span>
          </div>
          <div>
            <span className="text-slate-400 font-mono text-[10px] block uppercase">القيمة المقررة</span>
            <span className="font-bold text-orange-600 dark:text-orange-400 font-mono">
              {collab.collaborationType === "DURATION"
                ? `${collab.metricValue} أشهر تعاقدية`
                : `${collab.metricValue} مبادرات / مشاريع`}
            </span>
          </div>
          <div>
            <span className="text-slate-400 font-mono text-[10px] block uppercase">حالة الاعتماد</span>
            <span className="font-bold text-slate-800 dark:text-slate-200 print:text-slate-900">
              {collab.status === "ACTIVE"
                ? "ساري وموثق قانونياً"
                : collab.status === "COMPLETED"
                ? "مكتمل الأثر"
                : "مسودة قيد المراجعة"}
            </span>
          </div>
        </div>

        {/* Preamble */}
        <div className="text-xs text-slate-700 dark:text-slate-300 print:text-slate-800 leading-relaxed space-y-2">
          <p className="font-bold">
            بعون الله وتوفيقه، اتفق الطرفان المذكوران أعلاه على إبرام هذا التعاون المؤسسي وفقاً لمبادئ التكامل المدني والعمل التطوعي المنظم الموثق عبر منصة فولنثيوس:
          </p>
        </div>

        {/* Section 1: Objectives & Scope */}
        <div className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-4 print:border-slate-300">
          <h4 className="text-xs font-bold uppercase tracking-wider text-orange-600 font-mono">
            أولاً: نطاق ومجال الشراكة (Scope & Objectives)
          </h4>
          <p className="text-xs text-slate-700 dark:text-slate-300 print:text-slate-800 leading-relaxed whitespace-pre-wrap">
            {collab.description}
          </p>
        </div>

        {/* Section 2: Terms & Conditions */}
        <div className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-4 print:border-slate-300">
          <h4 className="text-xs font-bold uppercase tracking-wider text-orange-600 font-mono">
            ثانياً: البنود والالتزامات التعاقدية (Terms & Obligations)
          </h4>
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 print:bg-slate-50 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 print:text-slate-900 font-mono leading-relaxed whitespace-pre-wrap">
            {collab.terms}
          </div>
        </div>

        {/* Section 3: Notes if present */}
        {collab.notes && (
          <div className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-4 print:border-slate-300">
            <h4 className="text-xs font-bold uppercase tracking-wider text-orange-600 font-mono">
              ثالثاً: شروط وتوجيهات تنسيقية خاصة (Executive Directives)
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 print:text-slate-700 leading-relaxed">
              {collab.notes}
            </p>
          </div>
        )}

        {/* Section 4: Signatures & Verification Seal */}
        <div className="border-t-2 border-slate-900 pt-6 space-y-6 print:border-slate-900">
          <div className="grid grid-cols-2 gap-8 text-xs">
            {/* Sender Team Signature Block */}
            <div className="space-y-3 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400 block">
                اعتماد الطرف الأول: {collab.senderTeam.name}
              </span>
              <div className="h-14 flex items-end">
                {collab.senderTeam.signatureUrl ? (
                  <img
                    src={collab.senderTeam.signatureUrl}
                    alt="Authorized Signature"
                    className="h-12 object-contain"
                  />
                ) : (
                  <span className="text-[11px] text-slate-400 font-mono italic">
                    مفوض إدارة الفريق الأول
                  </span>
                )}
              </div>
              <div className="border-t border-slate-300 pt-1 text-[10px] text-slate-500 font-mono">
                التاريخ: {new Date(collab.createdAt).toLocaleDateString("ar-SA")}
              </div>
            </div>

            {/* Receiver Team Signature Block */}
            <div className="space-y-3 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400 block">
                اعتماد الطرف الثاني: {collab.receiverTeam.name}
              </span>
              <div className="h-14 flex items-end">
                {collab.receiverTeam.signatureUrl ? (
                  <img
                    src={collab.receiverTeam.signatureUrl}
                    alt="Authorized Signature"
                    className="h-12 object-contain"
                  />
                ) : (
                  <span className="text-[11px] text-slate-400 font-mono italic">
                    {collab.status === "ACTIVE"
                      ? "تم التوقيع إلكترونياً عبر المنصة"
                      : "بانتظار التوقيع والاعتماد"}
                  </span>
                )}
              </div>
              <div className="border-t border-slate-300 pt-1 text-[10px] text-slate-500 font-mono">
                التاريخ: {new Date(collab.updatedAt).toLocaleDateString("ar-SA")}
              </div>
            </div>
          </div>

          {/* Institutional Trust Seal */}
          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 border-t border-slate-100 pt-3">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>وثيقة رسمية مشفرة ومسجلة في سجل الشراكات المؤسسية لمنصة فولنثيوس</span>
            </div>
            <span>رمز التحقق: VT-MOU-{collab.id.slice(-8).toUpperCase()}</span>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* NEGOTIATION THREAD & ACTIONS (Hidden on Print)                */}
      {/* ------------------------------------------------------------- */}
      <div className="no-print space-y-6 pt-4 border-t border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-orange-500" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            سجل التفاوض والملاحظات على مسودة العقد
          </h3>
          <span className="text-xs text-slate-400 font-mono">
            ({collab.negotiations?.length || 0} ملاحظة مسجلة)
          </span>
        </div>

        {/* Negotiation Messages */}
        <div className="space-y-3">
          {collab.negotiations?.length === 0 ? (
            <div className="p-6 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
              لم تسجل أي ملاحظات أو اعتراضات على بنود هذه المسودة حتى الآن.
            </div>
          ) : (
            collab.negotiations.map((item: any) => (
              <div
                key={item.id}
                className={`p-4 rounded-2xl border text-xs space-y-2 ${
                  item.isObjection
                    ? "bg-red-500/5 border-red-500/20 text-slate-800 dark:text-slate-200"
                    : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {item.senderUser.name || "عضو الإدارة"}
                    </span>
                    {item.isObjection && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-500/10 text-red-600 text-[10px] font-bold border border-red-500/20">
                        <AlertTriangle className="h-3 w-3" />
                        <span>اعتراض رسمي على بند</span>
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {new Date(item.createdAt).toLocaleString("ar-SA")}
                  </span>
                </div>
                <p className="leading-relaxed whitespace-pre-wrap">{item.message}</p>
              </div>
            ))
          )}
        </div>

        {/* Input Form for New Negotiation Note/Objection */}
        {collab.status !== "ACTIVE" && collab.status !== "COMPLETED" && (
          <form onSubmit={handleSendMessage} className="space-y-3 pt-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                إضافة ملاحظة أو تسجيل اعتراض على البنود
              </label>
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="اكتب ملاحظاتك على البنود أو المقترحات البديلة لتعديل الصياغة..."
                className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-orange-500 leading-relaxed"
                required
              />
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isObjection}
                  onChange={(e) => setIsObjection(e.target.checked)}
                  className="rounded border-slate-300 text-red-600 focus:ring-red-500"
                />
                <span>تصنيف هذه الملاحظة كـ "اعتراض رسمي" على المسودة</span>
              </label>

              <button
                type="submit"
                disabled={sendingMessage}
                className="flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-orange-600/20 hover:bg-orange-500 transition-all disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{sendingMessage ? "جاري الإرسال..." : "إرسال الملاحظة"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
