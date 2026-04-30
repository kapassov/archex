import { NextResponse } from "next/server";
import type { Gender } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { rateLimit, requestKey } from "@/lib/security/rate-limit";

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const limited = rateLimit(requestKey(request, "assessment-start"), 20, 60_000);
    if (!limited.ok) {
      return NextResponse.json({ ok: false, error: "Слишком много попыток. Подождите немного." }, { status: 429 });
    }
    const { token } = await params;
    const link = await prisma.assessmentLink.findUnique({ where: { token } });
    if (!link || link.status !== "active") {
      return NextResponse.json({ ok: false, error: "Ссылка недоступна." }, { status: 404 });
    }
    if (link.expiresAt && link.expiresAt < new Date()) {
      await prisma.assessmentLink.update({ where: { id: link.id }, data: { status: "expired" } });
      return NextResponse.json({ ok: false, error: "Срок действия ссылки истек." }, { status: 410 });
    }
    if (link.maxSubmissions && link.completedCount >= link.maxSubmissions) {
      return NextResponse.json({ ok: false, error: "Лимит прохождений исчерпан." }, { status: 409 });
    }

    const data = parseParticipant(await request.json());
    const person = await prisma.person.create({
      data: {
        workspaceId: link.workspaceId,
        assessmentLinkId: link.id,
        name: data.name,
        age: data.age,
        gender: data.gender,
        email: data.email || null,
        phone: data.phone || null,
        scenario: link.scenario
      }
    });
    const session = await prisma.testSession.create({
      data: {
        workspaceId: link.workspaceId,
        personId: person.id,
        subjectType: "assessment_person",
        gender: data.gender,
        status: "started",
        metadata: { assessmentLinkId: link.id }
      }
    });
    const submission = await prisma.assessmentSubmission.create({
      data: {
        linkId: link.id,
        personId: person.id,
        sessionId: session.id,
        status: "started",
        consentGiven: true,
        startedAt: new Date()
      }
    });
    await prisma.assessmentLink.update({
      where: { id: link.id },
      data: { startedCount: { increment: 1 } }
    });

    return NextResponse.json({ ok: true, submissionId: submission.id });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Не удалось начать тест." },
      { status: 400 }
    );
  }
}

function parseParticipant(input: Record<string, unknown>) {
  const name = String(input.name ?? "").trim();
  const genderRaw = String(input.gender ?? "");
  const email = String(input.email ?? "").trim();
  const phone = String(input.phone ?? "").trim();
  const ageRaw = String(input.age ?? "").trim();
  const consent = input.consent === true;

  if (name.length < 2) throw new Error("Укажите имя.");
  if (genderRaw !== "male" && genderRaw !== "female") throw new Error("Выберите гендер.");
  if (!consent) throw new Error("Нужно согласие на обработку данных.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Некорректный email.");

  const age = ageRaw ? Number(ageRaw) : undefined;
  if (age !== undefined && (!Number.isInteger(age) || age < 12 || age > 100)) {
    throw new Error("Возраст должен быть от 12 до 100.");
  }

  const gender = genderRaw as Gender;
  return { name, gender, email, phone, age };
}
