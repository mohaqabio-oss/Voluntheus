import { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getTeamWorkload } from "@/lib/actions/tasks";
import { redirect } from "next/navigation";
import { WorkloadClient } from "./workload-client";
import { ShieldAlert, Activity } from "lucide-react";
import { isAdminTeamRole } from "@/lib/team-permissions";

export const metadata: Metadata = {
  title: "مؤشر ضغط العمل | فولنثيوس",
  description:
    "متابعة عبء وتوزيع المهام النشطة على المتطوعين لضمان عدالة التكليف وتفادي الإرهاق",
};

export default async function WorkloadPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login");
  }

  const isTeamAdmin =
    session.user.globalRole === "MASTER_ADMIN" ||
    isAdminTeamRole(session.user.activeTeamRole) ||
    Boolean(session.user.memberships?.some((m) => isAdminTeamRole(m.role)));

  if (!isTeamAdmin) {
    return (
      <div
        className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center text-rose-800 max-w-xl mx-auto my-12"
        dir="rtl"
      >
        <ShieldAlert className="h-10 w-10 mx-auto mb-3 text-rose-600" />
        <h2 className="text-lg font-bold mb-1">وصول مخصص لمسؤولي الفريق</h2>
        <p className="text-xs text-rose-700 leading-relaxed">
          هذه الصفحة مخصصة لمديري الفريق ومنسقي العمل لمراقبة وتوزيع عبء المهام
          على المتطوعين.
        </p>
      </div>
    );
  }

  const activeTeamId = session.user.activeTeamId || undefined;
  const result = await getTeamWorkload(activeTeamId);
  const members = result.success && result.data ? result.data : [];

  return (
    <div className="space-y-6" dir="rtl">
      {/* Calm Executive Header Card */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-[#F0FDFA] text-[#0D9488] border border-[#CCFBF1]">
              <Activity className="h-3.5 w-3.5" />
              <span>مؤشر وخريطة ضغط العمل</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-[#0F172A]">
              مؤشر ضغط العمل وتوزيع المهام
            </h1>
            <p className="text-sm text-[#475569] max-w-2xl leading-relaxed">
              تتبع عدد المهام قيد التنفيذ لكل متطوع لضمان التكليف المتوازن
              والعادل، وتفادي إرهاق أعضاء الفريق.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>متاح (0-1 مهمة)</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <span>معتدل (2-3 مهام)</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              <span>مضغوط (4+ مهام)</span>
            </div>
          </div>
        </div>
      </div>

      <WorkloadClient initialMembers={members as any} />
    </div>
  );
}
