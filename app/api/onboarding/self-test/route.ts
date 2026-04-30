import { NextResponse } from "next/server";
import type { Gender } from "@prisma/client";
import { apiError, requireApiWorkspace } from "@/lib/auth/api";
import { prisma } from "@/lib/db/prisma";
import { completeTestSession } from "@/lib/domain/workflows";

export async function POST(request: Request) {
  try {
    const { user, workspace } = await requireApiWorkspace();
    const body = (await request.json()) as Record<string, unknown>;
    const name = String(body.name ?? "").trim();
    const roleTitle = String(body.roleTitle ?? "").trim();
    const genderRaw = String(body.gender ?? "");
    const answers = Array.isArray(body.answers) ? body.answers : [];
    if (!name) throw new Error("Укажите имя.");
    if (genderRaw !== "male" && genderRaw !== "female") throw new Error("Выберите гендер.");
    const gender = genderRaw as Gender;

    const cleanAnswers = answers.map((item) => {
      const record = item as Record<string, unknown>;
      const questionId = Number(record.questionId);
      const value = Number(record.value);
      if (!Number.isInteger(questionId) || ![0, 0.5, 1].includes(value)) {
        throw new Error("Некорректные ответы теста.");
      }
      return { questionId, value };
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { name, roleTitle, onboardingCompleted: true }
    });
    const session = await prisma.testSession.create({
      data: {
        workspaceId: workspace.id,
        ownerUserId: user.id,
        subjectType: "owner",
        gender,
        status: "started",
        metadata: { source: "onboarding" }
      }
    });
    await completeTestSession(session.id, cleanAnswers);
    await prisma.auditLog.create({
      data: {
        workspaceId: workspace.id,
        userId: user.id,
        action: "onboarding_completed",
        entityType: "TestSession",
        entityId: session.id
      }
    });

    return NextResponse.json({ ok: true, sessionId: session.id });
  } catch (error) {
    const { status, body } = apiError(error);
    return NextResponse.json(body, { status });
  }
}
