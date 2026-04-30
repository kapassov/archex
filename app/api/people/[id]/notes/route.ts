import { NextResponse } from "next/server";
import { apiError, requireApiWorkspace } from "@/lib/auth/api";
import { prisma } from "@/lib/db/prisma";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { user, workspace } = await requireApiWorkspace();
    const body = (await request.json()) as Record<string, unknown>;
    const note = String(body.body ?? "").trim();
    if (!note) throw new Error("Заметка пустая.");
    const person = await prisma.person.findFirst({ where: { id, workspaceId: workspace.id, deletedAt: null } });
    if (!person) throw new Error("Профиль не найден.");
    await prisma.personNote.create({ data: { personId: id, authorId: user.id, body: note } });
    await prisma.auditLog.create({
      data: {
        workspaceId: workspace.id,
        userId: user.id,
        action: "note_created",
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
