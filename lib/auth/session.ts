import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/db/prisma";

export async function getSession() {
  return getServerSession(authOptions);
}

export async function requireUser() {
  const session = await getSession();
  if (!session?.user?.id) redirect("/login");
  return session.user;
}

export async function requireWorkspace() {
  const user = await requireUser();
  const workspaceId = user.workspaceId;
  if (!workspaceId) redirect("/app/onboarding");

  const membership = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: user.id } },
    include: { workspace: true }
  });
  if (!membership) redirect("/login");

  return { user, workspace: membership.workspace, role: membership.role };
}

export async function canAccessPerson(personId: string) {
  const { workspace } = await requireWorkspace();
  const person = await prisma.person.findFirst({
    where: { id: personId, workspaceId: workspace.id, deletedAt: null }
  });
  if (!person) redirect("/app/people");
  return { workspace, person };
}
