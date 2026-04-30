import { NextResponse } from "next/server";
import { requireWorkspace } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

export async function GET() {
  const { user, workspace } = await requireWorkspace();
  await prisma.auditLog.create({
    data: {
      workspaceId: workspace.id,
      userId: user.id,
      action: "data_exported",
      entityType: "Workspace",
      entityId: workspace.id
    }
  });
  const data = await prisma.workspace.findUnique({
    where: { id: workspace.id },
    include: {
      members: { include: { user: true } },
      links: true,
      people: {
        include: {
          notes: true,
          tags: { include: { tag: true } },
          sessions: { include: { profileResults: true, traitResults: true, riskProfile: true } },
          reports: true,
          comparisonReports: true,
          interviewKits: true
        }
      },
      tags: true,
      auditLogs: true
    }
  });

  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="archex-${workspace.id}.json"`
    }
  });
}
