import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { questionPlanForGender } from "@/lib/domain/config";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { AssessmentTestForm } from "@/components/assessment-forms";

export default async function AssessmentTestPage({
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
    include: { link: true, session: true, person: true }
  });
  if (!submission || submission.link.token !== token || !submission.session || !submission.person) notFound();

  const questions = await prisma.question.findMany({
    where: { block: { in: questionPlanForGender(submission.session.gender) } },
    include: { category: true },
    orderBy: [{ block: "asc" }, { sortOrder: "asc" }]
  });
  return (
    <main className="mx-auto max-w-5xl p-5">
      <Card>
        <CardHeader>
          <h1 className="text-2xl font-semibold">{submission.link.title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">Ответьте на все вопросы. Да = 1, Возможно = 0.5, Нет = 0.</p>
        </CardHeader>
        <CardContent>
          <AssessmentTestForm
            token={token}
            submissionId={submission.id}
            questions={questions.map((question) => ({
              id: question.id,
              text: question.text,
              block: question.block,
              categoryName: question.category.name
            }))}
          />
        </CardContent>
      </Card>
    </main>
  );
}
