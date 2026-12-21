import React from "react";
import type { Metadata } from "next";
import { getOversightDashboardData } from "@/lib/actions/oversight";
import { OversightDashboardClient } from "@/components/oversight/oversight-dashboard-client";

export const maxDuration = 60;

export const metadata: Metadata = {
  title: "بوابة الجهات الرقابية الرسمية | فولنثيوس",
  description:
    "لوحة متابعة الأداء الشهري والساعات المعتمدة للفرق العلمية والتطوعية المرتبطة بالجهة الرقابية.",
};

interface OversightPageProps {
  searchParams: Promise<{ entityId?: string }>;
}

export default async function OversightPage({ searchParams }: OversightPageProps) {
  const params = await searchParams;
  const { data } = await getOversightDashboardData(params.entityId);

  return <OversightDashboardClient data={data} />;
}
