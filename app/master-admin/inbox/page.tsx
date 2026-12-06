import React from "react";
import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { GlobalRole } from "@prisma/client";
import { getPlatformFeedbacks } from "@/lib/actions/feedback";
import { InboxClient } from "./inbox-client";

export const metadata: Metadata = {
  title: "صندوق المقترحات والملاحظات | Master Admin Inbox",
  description: "لوحة مراجعة المقترحات والملاحظات والتقارير التقنية الواردة لإدارة المنصة.",
};

export default async function MasterAdminInboxPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user || session.user.globalRole !== GlobalRole.MASTER_ADMIN) {
    redirect("/dashboard");
  }

  const res = await getPlatformFeedbacks();
  const feedbacks = res.success && res.data ? (res.data as any) : [];

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto">
      <InboxClient initialFeedbacks={feedbacks} />
    </div>
  );
}
