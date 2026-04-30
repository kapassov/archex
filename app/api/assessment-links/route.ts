import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { assessmentLinkSchema } from "@/lib/validation/links";

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session?.user?.id || !session.user.workspaceId) {
      return NextResponse.json({ ok: false, error: "Нужна авторизация." }, { status: 401 });
    }

    const membership = await prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId: session.user.workspaceId, userId: session.user.id } }
    });
    if (!membership) {
      return NextResponse.json({ ok: false, error: "Нет доступа к workspace." }, { status: 403 });
    }

    const parsed = assessmentLinkSchema.parse(await request.json());
    const token = crypto.randomBytes(24).toString("base64url");
    const link = await prisma.assessmentLink.create({
      data: {
        workspaceId: session.user.workspaceId,
        createdById: session.user.id,
        token,
        title: parsed.title,
        scenario: parsed.scenario,
        aiRequest: parsed.aiRequest,
        context: parsed.context,
        compareWithOwner: parsed.compareWithOwner,
        expiresAt: parsed.expiresAt ? new Date(parsed.expiresAt) : null,
        maxSubmissions: parsed.maxSubmissions,
        allowParticipantSummary: parsed.allowParticipantSummary,
        privacy: parsed.privacy,
        tags: parsed.tags
          ? parsed.tags
              .split(",")
              .map((tag) => tag.trim())
              .filter(Boolean)
          : []
      }
    });

    await prisma.auditLog.create({
      data: {
        workspaceId: session.user.workspaceId,
        userId: session.user.id,
        action: "assessment_link_created",
        entityType: "AssessmentLink",
        entityId: link.id
      }
    });

    return NextResponse.json({ ok: true, id: link.id, token: link.token });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Не удалось создать ссылку." },
      { status: 400 }
    );
  }
}
