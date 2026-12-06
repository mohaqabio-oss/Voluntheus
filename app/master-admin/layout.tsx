import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { loadShellContext } from "@/lib/server/shell-context";

export default async function MasterAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { authenticated, context } = await loadShellContext();

  if (!authenticated || !context) {
    redirect("/login");
  }

  if (context.role !== "MASTER_ADMIN") {
    redirect("/dashboard");
  }

  return <AppShell initialContext={context}>{children}</AppShell>;
}
