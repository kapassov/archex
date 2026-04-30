import { NextResponse } from "next/server";
import { apiError, requireApiWorkspace } from "@/lib/auth/api";
import { prisma } from "@/lib/db/prisma";
import { generateArtifactsForPerson } from "@/lib/domain/workflows";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { workspace } = await requireApiWorkspace();
    const session = await prisma.testSession.findFirst({
      where: { personId: id, workspaceId: workspace.id, status: "completed" },
      orderBy: { completedAt: "desc" }
    });
    if (!session) throw new Error("Нет завершенного теста.");
    const report = await generateArtifactsForPerson(id, session.id);
    return NextResponse.json({ ok: true, reportId: report.id });
  } catch (error) {
    const { status, body } = apiError(error);
    return NextResponse.json(body, { status });
  }
}
