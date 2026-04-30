import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { MetricBar } from "@/components/ui/metric-bar";

export default async function AssessmentCompletePage({
  params,
  searchParams
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ submission?: string }>;
}) {
  const { token } = await params;
  const { submission: submissionId } = await searchParams;
  if (!submissionId) notFound();

  const submission = await prisma.assessmentSubmission.findUnique({
    where: { id: submissionId },
    include: {
      link: true,
      session: {
        include: {
          profileResults: { include: { category: true }, orderBy: [{ group: "asc" }, { rank: "asc" }] }
        }
      }
    }
  });
  if (!submission || submission.link.token !== token) notFound();

  const visibleResults = submission.link.allowParticipantSummary
    ? submission.session?.profileResults.filter((result) => result.rank <= (result.group === "psychotype" ? 3 : 1)) ?? []
    : [];

  return (
    <main className="mx-auto grid min-h-screen max-w-3xl place-items-center p-5">
      <Card className="w-full">
        <CardHeader>
          <h1 className="text-3xl font-semibold tracking-normal">Спасибо, тест завершен</h1>
          <p className="mt-2 text-sm text-muted-foreground">Владелец ссылки получит профиль, отчет и рекомендации в своем кабинете.</p>
        </CardHeader>
        <CardContent>
          {visibleResults.length ? (
            <div className="grid gap-4">
              <div className="text-sm font-medium">Краткий результат</div>
              {visibleResults.map((result) => (
                <MetricBar key={result.id} label={result.category.name} value={result.percent} />
              ))}
            </div>
          ) : (
            <div className="rounded-md border bg-slate-50 p-4 text-sm text-muted-foreground">
              Полный private report доступен только владельцу assessment-ссылки.
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
