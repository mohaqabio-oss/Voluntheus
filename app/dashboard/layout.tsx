import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { loadShellContext } from "@/lib/server/shell-context";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { authenticated, hasTeamAccess, context } = await loadShellContext();

  if (!authenticated) {
    redirect("/login");
  }

  if (!hasTeamAccess || !context) {
    redirect("/");
  }

  return <AppShell initialContext={context}>{children}</AppShell>;
}
