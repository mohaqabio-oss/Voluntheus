import React from "react";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getMyApplications } from "@/lib/actions/applications";
import {
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  Building2,
  ShieldCheck,
  ArrowRight,
  ExternalLink,
  Calendar,
  Sparkles,
  Inbox,
} from "lucide-react";

export const metadata = {
  title: "طلبات الانضمام (طلباتي) | Voluntheus",
  description: "متابعة وتتبع حالات طلبات الانضمام للفرق التطوعية والأكاديمية المعتمدة",
};

export default async function MyApplicationsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/dashboard/my-applications");
  }

  const res = await getMyApplications();
  const applications = res.success && res.data ? res.data : [];

  const totalCount = applications.length;
  const pendingCount = applications.filter((a) => a.status === "PENDING").length;
  const approvedCount = applications.filter((a) => a.status === "APPROVED").length;
  const rejectedCount = applications.filter((a) => a.status === "REJECTED").length;

  return (
    <div className="space-y-8 max-w-6xl mx-auto" dir="rtl">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-orange bg-brand-orange/10 px-3 py-1 rounded-full mb-2 border border-brand-orange/20">
            <Sparkles className="h-3.5 w-3.5" />
            <span>نظام تتبع طلبات الانضمام الشفاف</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-brand-navy dark:text-white flex items-center gap-2.5">
            <FileText className="h-7 w-7 text-brand-orange" />
            <span>طلبات الانضمام (طلباتي)</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            تابع حالة طلبات الانضمام المقدمة للفرق والمؤسسات المعتمدة في المنصة بكل شفافية وبدون الحاجة للتواصل اليدوي.
          </p>
        </div>

        <Link
          href="/explore/teams"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold shadow-sm transition-all active:scale-95 shrink-0"
        >
          <span>تصفح الفرق المعتمدة</span>
          <ArrowRight className="h-3.5 w-3.5 rotate-180" />
        </Link>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-1">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">إجمالي الطلبات</span>
          <p className="text-2xl font-black text-brand-navy dark:text-white">{totalCount}</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/40 shadow-xs space-y-1">
          <span className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            <span>قيد المراجعة والتدقيق</span>
          </span>
          <p className="text-2xl font-black text-amber-700 dark:text-amber-300">{pendingCount}</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-900/40 shadow-xs space-y-1">
          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>تم القبول والاعتماد</span>
          </span>
          <p className="text-2xl font-black text-emerald-700 dark:text-emerald-300">{approvedCount}</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-1">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <XCircle className="h-3.5 w-3.5" />
            <span>غير مقبولة</span>
          </span>
          <p className="text-2xl font-black text-slate-600 dark:text-slate-400">{rejectedCount}</p>
        </div>
      </div>

      {/* Applications List */}
      {applications.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="h-16 w-16 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
            <Inbox className="h-8 w-8 text-slate-400" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="text-base font-bold text-brand-navy dark:text-white">
              لم تقدم أي طلب انضمام حتى الآن
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              استكشف الفرق المعتمدة في مجالات العمل التطوعي والأكاديمي وقدم طلب انضمامك للبدء في توثيق ساعاتك وخبراتك الميدانية.
            </p>
          </div>
          <div className="pt-2">
            <Link
              href="/explore/teams"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-navy dark:bg-brand-orange text-white text-xs font-bold hover:bg-brand-navy-light shadow-sm transition-all active:scale-95"
            >
              <span>استعراض دليل الفرق المعتمدة</span>
              <ArrowRight className="h-3.5 w-3.5 rotate-180" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => {
            const isApproved = app.status === "APPROVED";
            const isPending = app.status === "PENDING";
            const isRejected = app.status === "REJECTED";

            return (
              <div
                key={app.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-all space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                  {/* Team Identity */}
                  <div className="flex items-center gap-3.5">
                    {app.team.logoUrl ? (
                      <img
                        src={app.team.logoUrl}
                        alt={app.team.name}
                        className="h-12 w-12 rounded-xl object-contain bg-white p-1 ring-1 ring-slate-200 dark:ring-slate-700 shrink-0"
                      />
                    ) : (
                      <div className="h-12 w-12 rounded-xl bg-brand-navy text-brand-orange flex items-center justify-center font-bold shrink-0">
                        <Building2 className="h-6 w-6" />
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="font-bold text-base text-brand-navy dark:text-white">
                          {app.team.name}
                        </h2>
                        {app.team.isVerified && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                            <ShieldCheck className="h-3 w-3" />
                            <span>معتمد</span>
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {app.team.category && (
                          <span>التصنيف: {app.team.category.name}</span>
                        )}
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          <span>
                            تاريخ التقديم: {new Date(app.createdAt).toLocaleDateString("ar-EG", {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            })}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div className="shrink-0">
                    {isPending && (
                      <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300 text-xs font-bold">
                        <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400 animate-pulse" />
                        <span>قيد المراجعة والتدقيق</span>
                      </div>
                    )}

                    {isApproved && (
                      <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        <span>تم القبول والاعتماد</span>
                      </div>
                    )}

                    {isRejected && (
                      <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold">
                        <XCircle className="h-4 w-4 text-slate-500" />
                        <span>لم يتم القبول</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Details Section */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-slate-50/70 dark:bg-slate-950/40 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                  <div>
                    <span className="text-slate-400 font-semibold block mb-0.5">الاسم المقدم في الطلب</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{app.name} ({app.age} سنة)</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-0.5">المرحلة الدراسية / الأكاديمية</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{app.studyStage}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-0.5">التخصص أو المهارة</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{app.specialty || "عام"}</span>
                  </div>
                </div>

                {/* Application Motivation Note */}
                {app.reason && (
                  <div className="text-xs space-y-1">
                    <span className="text-slate-400 font-semibold">دافع ورسالة الانضمام المقدمة:</span>
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed bg-white dark:bg-slate-950 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                      {app.reason}
                    </p>
                  </div>
                )}

                {/* Status-specific contextual feedback & CTA */}
                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  {isPending && (
                    <p className="text-amber-700 dark:text-amber-400 text-[11px] leading-relaxed">
                      طلبك قيد الدراسة من قبل إدارة الفريق. سيتغير هذا المؤشر تلقائياً فور اعتماد الطلب أو تحديث حالته.
                    </p>
                  )}

                  {isApproved && (
                    <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 text-[11px]">
                      <span>تهانينا! أصبحت عضواً رسمياً في هذا الفريق، يمكنك الآن استلام وتوثيق المهام.</span>
                    </div>
                  )}

                  {isRejected && (
                    <p className="text-slate-500 text-[11px]">
                      نشكر لك اهتمامك بالتطوع. يمكنك استكشاف فرص أخرى تلائم اهتماماتك عبر دليل الفرق المفتوحة.
                    </p>
                  )}

                  <div className="flex items-center gap-2 mr-auto">
                    {isApproved && (
                      <Link
                        href="/dashboard"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-all"
                      >
                        <span>مساحة العمل</span>
                        <ArrowRight className="h-3.5 w-3.5 rotate-180" />
                      </Link>
                    )}
                    <Link
                      href={`/teams/${app.team.slug}`}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold text-xs transition-colors"
                    >
                      <span>صفحة الفريق</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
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
