import { AppShell } from "@/components/app-shell";
import { requireWorkspace } from "@/lib/auth/session";

export default async function PrivateLayout({ children }: { children: React.ReactNode }) {
  const { user, workspace } = await requireWorkspace();
  return (
    <AppShell userName={user.name} workspaceName={workspace.name}>
      {children}
    </AppShell>
  );
}
