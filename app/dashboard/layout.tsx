import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { loadShellContext } from "@/lib/server/shell-context";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { authenticated, hasTeamAccess, isOfficialSupervisor, context } =
    await loadShellContext();

  if (!authenticated) {
    redirect("/login");
  }

  if (isOfficialSupervisor) {
    redirect("/oversight");
  }

  if (!hasTeamAccess || !context) {
    redirect("/");
  }

  return <AppShell initialContext={context}>{children}</AppShell>;
}
