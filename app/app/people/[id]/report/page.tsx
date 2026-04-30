import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { canAccessPerson } from "@/lib/auth/session";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MetricBar } from "@/components/ui/metric-bar";
import { RegenerateReportButton } from "@/components/action-buttons";
import { DERIVED_TRAIT_LABELS } from "@/lib/domain/config";
import { confidenceLabel, formatPercent, riskLabel, safeJson } from "@/lib/utils";

type Sections = {
  summary?: string;
  verdict?: string;
  answer_to_request?: string;
  strengths?: string[];
  risks?: string[];
  pressure_behavior?: string;
  communication?: string[];
  motivation?: string[];
  demotivation?: string[];
  dont_do?: string[];
  best_tasks?: string[];
  avoid_tasks?: string[];
  red_flags?: string[];
  green_flags?: string[];
  confidence?: string;
  disclaimer?: string;
};

type PromptInput = {
  promptVersion?: string;
  aiRequest?: string;
  context?: string;
};

export default async function PersonReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await canAccessPerson(id);
  const person = await prisma.person.findUniqueOrThrow({
    where: { id },
    include: {
      reports: { orderBy: { createdAt: "desc" }, take: 1 },
      interviewKits: { orderBy: { createdAt: "desc" }, take: 1 },
      sessions: {
        where: { status: "completed" },
        orderBy: { completedAt: "desc" },
        take: 1,
        include: {
          profileResults: { include: { category: true }, orderBy: [{ group: "asc" }, { rank: "asc" }] },
          traitResults: true,
          riskProfile: true
        }
      }
    }
  });
  const report = person.reports[0];
  const interviewKit = person.interviewKits[0];
  const session = person.sessions[0];
  const sections = safeJson<Sections>(report?.sections, {});
  const promptInput = safeJson<PromptInput>(report?.promptInput, {});
  const checks = [
    ...(sections.red_flags ?? []).slice(0, 3),
    "Проверьте выводы через интервью, факты прошлого опыта и короткую рабочую задачу."
  ].slice(0, 4);

  return (
    <div className="grid gap-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="text-3xl font-semibold tracking-normal">Отчет: {person.name}</h1>
          <p className="mt-2 text-sm text-muted-foreground">Private report доступен только участникам workspace.</p>
        </div>
        <div className="flex gap-2">
          <Link href={`/app/people/${person.id}/compare`}><Button variant="secondary">Сравнение</Button></Link>
          <RegenerateReportButton personId={person.id} />
        </div>
      </div>

      {!report ? (
        <Card>
          <CardContent className="text-sm text-muted-foreground">Отчет еще не создан. Если тест завершен, нажмите перегенерацию.</CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
            <Card>
              <CardHeader>
                <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
                  <div>
                    <h2 className="text-lg font-semibold">Decision memo</h2>
                    <p className="mt-1 text-sm text-muted-foreground">{sections.summary}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge>Fit {report.fitScore}/100</Badge>
                    <Badge>{riskLabel(report.riskLevel)}</Badge>
                    <Badge>{confidenceLabel(report.confidenceLevel)}</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="grid gap-5 text-sm leading-6">
                <div>
                  <div className="text-xs font-medium uppercase text-muted-foreground">Вердикт</div>
                  <p className="mt-2 text-base font-medium leading-7">{sections.verdict}</p>
                </div>
                <div>
                  <div className="text-xs font-medium uppercase text-muted-foreground">Ответ на исходный запрос</div>
                  <p className="mt-2">{sections.answer_to_request}</p>
                </div>
                <div>
                  <div className="text-xs font-medium uppercase text-muted-foreground">Под давлением</div>
                  <p className="mt-2">{sections.pressure_behavior}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><h2 className="text-lg font-semibold">Качество вывода</h2></CardHeader>
              <CardContent className="grid gap-4 text-sm">
                <MemoMetric label="Fit score" value={`${report.fitScore}/100`} />
                <MemoMetric label="Risk level" value={riskLabel(report.riskLevel)} />
                <MemoMetric label="Confidence" value={confidenceLabel(report.confidenceLevel)} />
                <div className="rounded-md border bg-slate-50 p-3">
                  <div className="text-xs text-muted-foreground">Модель</div>
                  <div className="mt-1 font-medium">{report.model ?? "не указана"}</div>
                </div>
                <div className="rounded-md border bg-slate-50 p-3">
                  <div className="text-xs text-muted-foreground">Prompt</div>
                  <div className="mt-1 font-medium">{promptInput.promptVersion ?? "archex-report"}</div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
            <Card>
              <CardHeader><h2 className="text-lg font-semibold">Что проверить перед решением</h2></CardHeader>
              <CardContent className="grid gap-3 text-sm leading-6">
                {checks.map((item) => (
                  <div key={item} className="rounded-md border bg-slate-50 p-3">{item}</div>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><h2 className="text-lg font-semibold">Контекст анализа</h2></CardHeader>
              <CardContent className="grid gap-3 text-sm leading-6">
                <div>
                  <div className="text-xs font-medium uppercase text-muted-foreground">Запрос</div>
                  <p className="mt-1">{promptInput.aiRequest || "Запрос не указан."}</p>
                </div>
                <div>
                  <div className="text-xs font-medium uppercase text-muted-foreground">Контекст</div>
                  <p className="mt-1">{promptInput.context || "Контекст не указан."}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {session ? (
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader><h2 className="text-lg font-semibold">Профиль психотипов</h2></CardHeader>
                <CardContent className="grid gap-4">
                  {session.profileResults.filter((item) => item.group === "psychotype").map((item) => (
                    <MetricBar key={item.id} label={item.category.name} value={item.percent} />
                  ))}
                </CardContent>
              </Card>
              <Card>
                <CardHeader><h2 className="text-lg font-semibold">Профиль архетипов</h2></CardHeader>
                <CardContent className="grid gap-4">
                  {session.profileResults.filter((item) => item.group === "archetype").map((item) => (
                    <MetricBar key={item.id} label={item.category.name} value={item.percent} />
                  ))}
                </CardContent>
              </Card>
            </div>
          ) : null}

          {session?.traitResults?.length ? (
            <Card>
              <CardHeader>
                <h2 className="text-lg font-semibold">Derived traits</h2>
                <p className="text-sm text-muted-foreground">Сводные рабочие качества, рассчитанные поверх психотипов и архетипов.</p>
              </CardHeader>
              <CardContent className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                {session.traitResults.map((trait) => (
                  <div key={trait.id} className="rounded-md border bg-slate-50 p-3">
                    <div className="text-sm font-medium">{DERIVED_TRAIT_LABELS[trait.trait]}</div>
                    <div className="mt-2 flex items-center justify-between gap-3 text-sm">
                      <span className="text-muted-foreground">{riskLabel(trait.level)}</span>
                      <span className="font-semibold">{formatPercent(trait.score)}</span>
                    </div>
                    <div className="mt-3 h-1.5 rounded-full bg-muted">
                      <div className="h-1.5 rounded-full bg-teal-700" style={{ width: `${Math.max(4, Math.min(100, trait.score))}%` }} />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : null}

          <div className="grid gap-6 lg:grid-cols-2">
            <Section title="Сильные стороны" items={sections.strengths} />
            <Section title="Зоны риска" items={sections.risks} />
            <Section title="Как общаться" items={sections.communication} />
            <Section title="Как мотивировать" items={sections.motivation} />
            <Section title="Что демотивирует" items={sections.demotivation} />
            <Section title="Что нельзя делать" items={sections.dont_do} />
            <Section title="Где раскрывается лучше" items={sections.best_tasks} />
            <Section title="Для чего лучше не подходит" items={sections.avoid_tasks} />
            <Section title="Red flags" items={sections.red_flags} />
            <Section title="Green flags" items={sections.green_flags} />
          </div>

          {session?.riskProfile ? (
            <Card>
              <CardHeader><h2 className="text-lg font-semibold">Риск-профиль</h2></CardHeader>
              <CardContent className="grid gap-3 md:grid-cols-2">
                {safeJson<Array<{ label: string; level: string; why: string; action: string }>>(session.riskProfile.details, []).map((risk) => (
                  <div key={risk.label} className="rounded-md border p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="font-medium">{risk.label}</div>
                      <Badge>{riskLabel(risk.level)}</Badge>
                    </div>
                    <p className="mt-3 text-sm text-muted-foreground">{risk.why}</p>
                    <p className="mt-2 text-sm">{risk.action}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : null}

          {interviewKit ? (
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <h2 className="text-lg font-semibold">Interview Kit</h2>
                <Badge>{interviewKit.verdict}</Badge>
              </CardHeader>
              <CardContent className="grid gap-6 lg:grid-cols-2">
                {Object.entries(safeJson<Record<string, string[] | string>>(interviewKit.sections, {}))
                  .filter(([key]) => key !== "disclaimer" && key !== "verdict")
                  .map(([key, value]) => (
                    <div key={key} className="rounded-md border p-4">
                      <div className="font-medium">{key}</div>
                      <div className="mt-3 grid gap-2 text-sm leading-6">
                        {Array.isArray(value) ? value.map((item) => <div key={item}>{item}</div>) : <div>{value}</div>}
                      </div>
                    </div>
                  ))}
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardContent className="text-sm leading-6 text-muted-foreground">{sections.disclaimer}</CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function Section({ title, items }: { title: string; items?: string[] }) {
  return (
    <Card>
      <CardHeader><h2 className="text-lg font-semibold">{title}</h2></CardHeader>
      <CardContent>
        <ul className="grid gap-2 text-sm leading-6">
          {(items?.length ? items : ["Нет данных."]).map((item) => <li key={item}>{item}</li>)}
        </ul>
      </CardContent>
    </Card>
  );
}

function MemoMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border bg-slate-50 p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 text-lg font-semibold">{value}</div>
    </div>
  );
}
