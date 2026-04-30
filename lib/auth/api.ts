import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

export class ApiError extends Error {
  constructor(
    message: string,
    public status = 400
  ) {
    super(message);
  }
}

export async function requireApiWorkspace() {
  const session = await getSession();
  if (!session?.user?.id || !session.user.workspaceId) {
    throw new ApiError("Нужна авторизация.", 401);
  }

  const membership = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId: session.user.workspaceId, userId: session.user.id } },
    include: { workspace: true, user: true }
  });
  if (!membership) {
    throw new ApiError("Нет доступа к workspace.", 403);
  }

  return {
    user: membership.user,
    workspace: membership.workspace,
    role: membership.role
  };
}

export function apiError(error: unknown) {
  if (error instanceof ApiError) {
    return { status: error.status, body: { ok: false, error: error.message } };
  }
  return {
    status: 400,
    body: { ok: false, error: error instanceof Error ? error.message : "Не удалось выполнить действие." }
  };
}
