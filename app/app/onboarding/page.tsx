import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { requireWorkspace } from "@/lib/auth/session";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { SelfTestForm } from "@/components/test-form";

export default async function OnboardingPage() {
  const { user } = await requireWorkspace();
  const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
  if (dbUser?.onboardingCompleted) {
    const ownSession = await prisma.testSession.findFirst({
      where: { ownerUserId: user.id, subjectType: "owner", status: "completed" },
      orderBy: { completedAt: "desc" }
    });
    if (ownSession) redirect("/app/my-profile");
  }

  const questions = await prisma.question.findMany({
    include: { category: true },
    orderBy: [{ block: "asc" }, { sortOrder: "asc" }]
  });

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-normal">Собственный профиль</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
          Это первый шаг: платформа построит вашу карту паттернов, чтобы потом сравнивать с другими людьми. Мы не ставим диагнозы и не оцениваем людей как хороших или плохих.
        </p>
      </div>
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold">Онбординг владельца</h2>
          <p className="text-sm text-muted-foreground">Ответы: Да = 1, Возможно = 0.5, Нет = 0.</p>
        </CardHeader>
        <CardContent>
          <SelfTestForm
            initialName={user.name}
            questions={questions.map((question) => ({
              id: question.id,
              text: question.text,
              block: question.block,
              categoryName: question.category.name
            }))}
          />
        </CardContent>
      </Card>
    </div>
  );
}
