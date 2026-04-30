import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { requireWorkspace } from "@/lib/auth/session";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { inputClass, selectClass } from "@/components/ui/field";
import { confidenceLabel, initials, riskLabel, safeJson, scenarioLabel, statusLabel } from "@/lib/utils";

export default async function PeoplePage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; risk?: string; scenario?: string }> }) {
  const { workspace } = await requireWorkspace();
  const params = await searchParams;
  const where = {
    workspaceId: workspace.id,
    deletedAt: null,
    name: params.q ? { contains: params.q, mode: "insensitive" as const } : undefined,
    status: params.status && params.status !== "all" ? (params.status as any) : undefined,
    riskLevel: params.risk && params.risk !== "all" ? (params.risk as any) : undefined,
    scenario: params.scenario && params.scenario !== "all" ? (params.scenario as any) : undefined
  };
  const [people, totalCount, highRiskCount, activePipelineCount, hiredCount] = await Promise.all([
    prisma.person.findMany({
      where,
      include: { tags: { include: { tag: true } } },
      orderBy: { createdAt: "desc" }
    }),
    prisma.person.count({ where: { workspaceId: workspace.id, deletedAt: null } }),
    prisma.person.count({ where: { workspaceId: workspace.id, deletedAt: null, riskLevel: "high" } }),
    prisma.person.count({ where: { workspaceId: workspace.id, deletedAt: null, status: { in: ["new", "reviewing"] } } }),
    prisma.person.count({ where: { workspaceId: workspace.id, deletedAt: null, status: "hired" } })
  ]);

  const filteredLabel = people.length === totalCount ? "вся база" : "по фильтру";

  return (
    <div className="grid gap-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="text-3xl font-semibold tracking-normal">Библиотека людей</h1>
          <p className="mt-2 text-sm text-muted-foreground">Рабочая CRM по профилям: статусы, риски, сценарии, теги и быстрый переход к отчетам.</p>
        </div>
        <Link href="/app/links/new">
          <Button>Создать ссылку</Button>
        </Link>
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        <StatCard title="Всего профилей" value={totalCount} caption={filteredLabel} />
        <StatCard title="В работе" value={activePipelineCount} caption="новые и в рассмотрении" />
        <StatCard title="Высокий риск" value={highRiskCount} caption="требуют проверки контекста" />
        <StatCard title="Наняты" value={hiredCount} caption="переведены в статус hired" />
      </div>

      <Card>
        <CardContent className="grid gap-4">
          <div className="flex flex-wrap gap-2">
            <QuickFilter href="/app/people" active={!params.status && !params.risk && !params.scenario}>Все</QuickFilter>
            <QuickFilter href="/app/people?status=new" active={params.status === "new"}>Новые</QuickFilter>
            <QuickFilter href="/app/people?status=reviewing" active={params.status === "reviewing"}>В рассмотрении</QuickFilter>
            <QuickFilter href="/app/people?risk=high" active={params.risk === "high"}>Высокий риск</QuickFilter>
            <QuickFilter href="/app/people?scenario=hiring" active={params.scenario === "hiring"}>Найм</QuickFilter>
            <QuickFilter href="/app/people?scenario=partnership" active={params.scenario === "partnership"}>Партнерство</QuickFilter>
          </div>
          <form className="grid gap-3 md:grid-cols-[1fr_12rem_12rem_12rem_auto]">
            <input className={inputClass} name="q" placeholder="Поиск по имени" defaultValue={params.q ?? ""} />
            <select className={selectClass} name="status" defaultValue={params.status ?? "all"}>
              <option value="all">Все статусы</option>
              <option value="new">Новый</option>
              <option value="reviewing">В рассмотрении</option>
              <option value="hired">Нанят</option>
              <option value="declined">Отказ</option>
              <option value="partner">Партнер</option>
              <option value="client">Клиент</option>
              <option value="archived">Архив</option>
            </select>
            <select className={selectClass} name="risk" defaultValue={params.risk ?? "all"}>
              <option value="all">Любой риск</option>
              <option value="low">Низкий</option>
              <option value="medium">Средний</option>
              <option value="high">Высокий</option>
            </select>
            <select className={selectClass} name="scenario" defaultValue={params.scenario ?? "all"}>
              <option value="all">Все сценарии</option>
              <option value="hiring">Найм</option>
              <option value="partnership">Партнерство</option>
              <option value="employee">Сотрудник</option>
              <option value="client">Клиент</option>
              <option value="personal">Личные отношения</option>
            </select>
            <Button>Фильтр</Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-4">
        {people.map((person) => {
          const top = safeJson<Array<{ name: string; percent: number }>>(person.topPsychotypes, []);
          const archetype = safeJson<{ name?: string; percent?: number }>(person.topArchetype, {});
          return (
            <Link key={person.id} href={`/app/people/${person.id}`} className="rounded-lg border bg-white p-4 shadow-soft transition hover:bg-slate-50">
              <div className="grid gap-4 lg:grid-cols-[auto_1fr_18rem] lg:items-center">
                <div className="flex size-12 items-center justify-center rounded-md bg-slate-900 font-semibold text-white">{initials(person.name)}</div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold">{person.name}</h2>
                    <Badge>{scenarioLabel(person.scenario)}</Badge>
                    <Badge>{statusLabel(person.status)}</Badge>
                  </div>
                  <div className="mt-2 text-sm text-muted-foreground">
                    Топ: {top.map((item) => `${item.name} ${Math.round(item.percent)}%`).join(", ") || "нет данных"} · Архетип: {archetype.name ?? "нет данных"}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {person.tags.map(({ tag }) => (
                      <Badge key={tag.id} className="bg-slate-50">
                        {tag.name}
                      </Badge>
                    ))}
                    {!person.tags.length ? <span className="text-xs text-muted-foreground">Без тегов</span> : null}
                  </div>
                </div>
                <div className="grid gap-2 text-sm lg:grid-cols-3 lg:text-center">
                  <Signal label="Fit" value={person.fitScore ? `${person.fitScore}/100` : "—"} />
                  <Signal label="Риск" value={riskLabel(person.riskLevel)} />
                  <Signal label="Уверенность" value={confidenceLabel(person.confidenceLevel)} />
                </div>
              </div>
            </Link>
          );
        })}
        {!people.length ? <Card><CardContent className="text-sm text-muted-foreground">Пока нет людей по выбранным фильтрам.</CardContent></Card> : null}
      </div>
    </div>
  );
}

function StatCard({ title, value, caption }: { title: string; value: number; caption: string }) {
  return (
    <Card>
      <CardContent>
        <div className="text-sm text-muted-foreground">{title}</div>
        <div className="mt-2 text-2xl font-semibold">{value}</div>
        <div className="mt-1 text-xs text-muted-foreground">{caption}</div>
      </CardContent>
    </Card>
  );
}

function QuickFilter({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`rounded-md border px-3 py-2 text-sm font-medium transition ${
        active ? "border-primary bg-primary text-primary-foreground" : "bg-white text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      {children}
    </Link>
  );
}

function Signal({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border bg-slate-50 px-3 py-2">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 font-medium">{value}</div>
    </div>
  );
}
