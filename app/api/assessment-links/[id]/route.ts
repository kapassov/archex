import { NextResponse } from "next/server";
import { apiError, requireApiWorkspace } from "@/lib/auth/api";
import { prisma } from "@/lib/db/prisma";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { workspace } = await requireApiWorkspace();
    const body = (await request.json()) as Record<string, unknown>;
    const status = String(body.status ?? "");
    if (!["active", "disabled", "expired"].includes(status)) throw new Error("Некорректный статус ссылки.");
    await prisma.assessmentLink.update({
      where: { id, workspaceId: workspace.id },
      data: { status: status as "active" | "disabled" | "expired" }
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const { status, body } = apiError(error);
    return NextResponse.json(body, { status });
  }
}
