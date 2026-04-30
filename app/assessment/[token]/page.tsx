import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { scenarioLabel } from "@/lib/utils";
import { AssessmentStartForm } from "@/components/assessment-forms";

export default async function AssessmentStartPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const link = await prisma.assessmentLink.findUnique({ where: { token } });
  if (!link) notFound();

  if (link.status === "active") {
    await prisma.assessmentLink.update({ where: { id: link.id }, data: { viewsCount: { increment: 1 } } });
  }

  const unavailable = link.status !== "active" || Boolean(link.expiresAt && link.expiresAt < new Date()) || Boolean(link.maxSubmissions && link.completedCount >= link.maxSubmissions);

  return (
    <main className="mx-auto grid min-h-screen max-w-4xl place-items-center p-5">
      <Card className="w-full">
        <CardHeader>
          <div className="text-sm font-medium text-teal-800">{scenarioLabel(link.scenario)}</div>
          <h1 className="mt-2 text-3xl font-semibold tracking-normal">{link.title}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
            Вы пройдете тест по поведенческим паттернам. Это не медицинская диагностика. Результат помогает владельцу ссылки лучше понять формат взаимодействия в указанном контексте.
          </p>
        </CardHeader>
        <CardContent>
          {unavailable ? (
            <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Ссылка недоступна или срок действия истек.</div>
          ) : (
            <AssessmentStartForm token={token} />
          )}
        </CardContent>
      </Card>
    </main>
  );
}
