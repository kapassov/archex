import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { completeTestSession, generateArtifactsForPerson } from "@/lib/domain/workflows";
import { rateLimit, requestKey } from "@/lib/security/rate-limit";

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const limited = rateLimit(requestKey(request, "assessment-submit"), 12, 60_000);
    if (!limited.ok) {
      return NextResponse.json({ ok: false, error: "Слишком много отправок. Подождите немного." }, { status: 429 });
    }
    const { token } = await params;
    const data = parseSubmission(await request.json());
    const submission = await prisma.assessmentSubmission.findUniqueOrThrow({
      where: { id: data.submissionId },
      include: { link: true, person: true, session: true }
    });

    if (submission.link.token !== token || !submission.session || !submission.person) {
      return NextResponse.json({ ok: false, error: "Некорректная ссылка теста." }, { status: 403 });
    }
    if (submission.status === "completed") {
      return NextResponse.json({ ok: true, completed: true });
    }

    await completeTestSession(submission.session.id, data.answers);
    await generateArtifactsForPerson(submission.person.id, submission.session.id);
    await prisma.assessmentSubmission.update({
      where: { id: submission.id },
      data: { status: "completed", completedAt: new Date() }
    });
    await prisma.assessmentLink.update({
      where: { id: submission.link.id },
      data: { completedCount: { increment: 1 } }
    });
    await prisma.auditLog.create({
      data: {
        workspaceId: submission.link.workspaceId,
        action: "assessment_submitted",
        entityType: "AssessmentSubmission",
        entityId: submission.id
      }
    });

    return NextResponse.json({ ok: true, completed: true });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Не удалось завершить тест." },
      { status: 400 }
    );
  }
}

function parseSubmission(input: Record<string, unknown>) {
  const submissionId = String(input.submissionId ?? "").trim();
  if (!submissionId) throw new Error("Не найдено прохождение теста.");
  const rawAnswers = Array.isArray(input.answers) ? input.answers : [];
  const answers = rawAnswers.map((item) => {
    const record = item as Record<string, unknown>;
    const questionId = Number(record.questionId);
    const value = Number(record.value);
    if (!Number.isInteger(questionId) || ![0, 0.5, 1].includes(value)) {
      throw new Error("Некорректные ответы теста.");
    }
    return { questionId, value };
  });
  if (!answers.length) throw new Error("Ответьте на вопросы теста.");
  return { submissionId, answers };
}
