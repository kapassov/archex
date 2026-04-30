import { NextResponse } from "next/server";
import type { PersonStatus } from "@prisma/client";
import { apiError, requireApiWorkspace } from "@/lib/auth/api";
import { prisma } from "@/lib/db/prisma";

const statuses = new Set(["new", "reviewing", "hired", "declined", "partner", "client", "archived"]);

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { user, workspace } = await requireApiWorkspace();
    const body = (await request.json()) as Record<string, unknown>;
    const status = String(body.status ?? "");
    if (!statuses.has(status)) throw new Error("Некорректный статус.");
    await prisma.person.update({
      where: { id, workspaceId: workspace.id },
      data: { status: status as PersonStatus }
    });
    await prisma.auditLog.create({
      data: {
        workspaceId: workspace.id,
        userId: user.id,
        action: "person_updated",
        entityType: "Person",
        entityId: id,
        metadata: { status }
      }
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const { status, body } = apiError(error);
    return NextResponse.json(body, { status });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { user, workspace } = await requireApiWorkspace();
    await prisma.person.update({
      where: { id, workspaceId: workspace.id },
      data: {
        deletedAt: new Date(),
        name: "Удаленные данные",
        email: null,
        phone: null,
        avatarUrl: null,
        aiSummary: null
      }
    });
    await prisma.auditLog.create({
      data: {
        workspaceId: workspace.id,
        userId: user.id,
        action: "data_deleted",
        entityType: "Person",
        entityId: id
      }
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const { status, body } = apiError(error);
    return NextResponse.json(body, { status });
  }
}
