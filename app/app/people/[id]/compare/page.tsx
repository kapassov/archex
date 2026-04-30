import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { canAccessPerson } from "@/lib/auth/session";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RegenerateReportButton } from "@/components/action-buttons";
import { riskLabel, safeJson } from "@/lib/utils";

type Comparison = {
  summary?: string;
  compatibilityScore?: number;
  matches?: string[];
  differences?: string[];
  friction?: string[];
  misinterpretations?: string[];
  task_setting?: string[];
  feedback?: string[];
  conflict_talk?: string[];
  agreements?: string[];
  weak_patterns?: string[];
  practical_advice?: string[];
  disclaimer?: string;
};

export default async function ComparePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await canAccessPerson(id);
  const person = await prisma.person.findUniqueOrThrow({
    where: { id },
    include: { comparisonReports: { orderBy: { createdAt: "desc" }, take: 1 } }
  });
  const comparison = person.comparisonReports[0];
  const sections = safeJson<Comparison>(comparison?.sections, {});

  return (
    <div className="grid gap-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="text-3xl font-semibold tracking-normal">Сравнение: я и {person.name}</h1>
          <p className="mt-2 text-sm text-muted-foreground">Совместимость, зоны трения и практические договоренности.</p>
        </div>
        <Link href={`/app/people/${person.id}/chat`}><Button>Обсудить в AI-чате</Button></Link>
      </div>

      {!comparison ? (
        <Card>
          <CardContent className="grid gap-4">
            <p className="text-sm text-muted-foreground">Сравнение не создано. Нужен собственный профиль владельца и включенная настройка сравнения у ссылки.</p>
            <RegenerateReportButton personId={person.id} label="Попробовать создать" />
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">Compatibility score</h2>
                <p className="text-sm text-muted-foreground">{sections.summary}</p>
              </div>
              <div className="flex gap-2">
                <Badge>{sections.compatibilityScore ?? comparison.compatibilityScore}</Badge>
                <Badge>{riskLabel(comparison.riskLevel)}</Badge>
              </div>
            </CardHeader>
          </Card>
          <div className="grid gap-6 lg:grid-cols-2">
            <Section title="Где совпадения" items={sections.matches} />
            <Section title="Где различия" items={sections.differences} />
            <Section title="Где будет трение" items={sections.friction} />
            <Section title="Как можно неверно интерпретировать" items={sections.misinterpretations} />
            <Section title="Как ставить задачи" items={sections.task_setting} />
            <Section title="Как давать обратную связь" items={sections.feedback} />
            <Section title="Как обсуждать конфликты" items={sections.conflict_talk} />
            <Section title="Какие договоренности фиксировать" items={sections.agreements} />
            <Section title="Что будет работать плохо" items={sections.weak_patterns} />
            <Section title="Практические советы" items={sections.practical_advice} />
          </div>
          <Card><CardContent className="text-sm text-muted-foreground">{sections.disclaimer}</CardContent></Card>
        </>
      )}
    </div>
  );
}

function Section({ title, items }: { title: string; items?: string[] }) {
  return (
    <Card>
      <CardHeader><h2 className="text-lg font-semibold">{title}</h2></CardHeader>
      <CardContent className="grid gap-2 text-sm leading-6">
        {(items?.length ? items : ["Нет данных."]).map((item) => <div key={item}>{item}</div>)}
      </CardContent>
    </Card>
  );
}
