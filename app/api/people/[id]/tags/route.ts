import { NextResponse } from "next/server";
import { apiError, requireApiWorkspace } from "@/lib/auth/api";
import { prisma } from "@/lib/db/prisma";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { workspace } = await requireApiWorkspace();
    const body = (await request.json()) as Record<string, unknown>;
    const name = String(body.name ?? "").trim();
    if (!name) throw new Error("Тег пустой.");
    const person = await prisma.person.findFirst({ where: { id, workspaceId: workspace.id, deletedAt: null } });
    if (!person) throw new Error("Профиль не найден.");
    const tag = await prisma.tag.upsert({
      where: { workspaceId_name: { workspaceId: workspace.id, name } },
      update: {},
      create: { workspaceId: workspace.id, name }
    });
    await prisma.personTag.upsert({
      where: { personId_tagId: { personId: id, tagId: tag.id } },
      update: {},
      create: { personId: id, tagId: tag.id }
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const { status, body } = apiError(error);
    return NextResponse.json(body, { status });
  }
}
