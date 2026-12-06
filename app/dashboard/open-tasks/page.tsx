import { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getOpenShiftTasks } from "@/lib/actions/tasks";
import { OpenTasksClient } from "./open-tasks-client";
import { Sparkles } from "lucide-react";

export const metadata: Metadata = {
  title: "بورصة المهام المفتوحة | فولنثيوس",
  description:
    "استعرض المهام التطوعية المفتوحة للاستلام الذاتي واكتسب نقاط الخبرة والساعات المعتمدة",
};

export default async function OpenTasksPage() {
  const session = await getServerSession(authOptions);
  const activeTeamId = session?.user?.activeTeamId || undefined;

  const result = await getOpenShiftTasks({ teamId: activeTeamId });
  const tasks = result.success && result.data ? result.data : [];

  return (
    <div className="space-y-6" dir="rtl">
      {/* Calm Executive Header Card */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-[#F0FDFA] text-[#0D9488] border border-[#CCFBF1]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>بورصة المهام التطوعية</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-[#0F172A]">
              المهام المفتوحة للاستلام الذاتي
            </h1>
            <p className="text-sm text-[#475569] max-w-2xl leading-relaxed">
              اختر المهام المناسبة لمهاراتك ووقتك، واستلمها بنقرة واحدة لتكسب
              ساعات موثقة ونقاط خبرة تُضاف تلقائياً إلى جوازك التطوعي.
            </p>
          </div>
          <div className="flex items-center gap-3 self-start md:self-center">
            <div className="px-5 py-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-center min-w-[120px]">
              <span className="block text-xs font-medium text-[#475569]">
                المهام المتاحة
              </span>
              <span className="text-2xl font-bold text-[#0D9488] tabular-nums">
                {tasks.length}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Task Cards Grid */}
      <OpenTasksClient initialTasks={tasks as any} />
    </div>
  );
}
