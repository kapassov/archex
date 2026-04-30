import { NextResponse } from "next/server";
import { requireWorkspace } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { answerChatForPerson } from "@/lib/domain/workflows";
import { rateLimit, requestKey } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  try {
    const { user, workspace } = await requireWorkspace();
    const limited = rateLimit(requestKey(request, `profile-chat:${user.id}`), 20, 60_000);
    if (!limited.ok) {
      return NextResponse.json({ ok: false, error: "Слишком много вопросов за минуту. Подождите немного." }, { status: 429 });
    }
    const body = await request.json();
    const person = await prisma.person.findFirst({
      where: { id: body.personId, workspaceId: workspace.id, deletedAt: null }
    });
    if (!person) {
      return NextResponse.json({ ok: false, error: "Профиль не найден." }, { status: 404 });
    }
    const result = await answerChatForPerson({
      personId: person.id,
      threadId: body.threadId,
      question: String(body.question ?? ""),
      userId: user.id
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Не удалось получить ответ." },
      { status: 400 }
    );
  }
}
