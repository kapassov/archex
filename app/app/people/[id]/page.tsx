import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { canAccessPerson } from "@/lib/auth/session";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DeletePersonButton, PersonNoteForm, PersonStatusForm, PersonTagForm } from "@/components/person-forms";
import { confidenceLabel, riskLabel, safeJson, scenarioLabel, statusLabel } from "@/lib/utils";

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await canAccessPerson(id);
  const person = await prisma.person.findUniqueOrThrow({
    where: { id },
    include: {
      notes: { orderBy: { createdAt: "desc" }, include: { author: true } },
      tags: { include: { tag: true } },
      sessions: {
        where: { status: "completed" },
        orderBy: { completedAt: "desc" },
        take: 6,
        include: { profileResults: { include: { category: true }, orderBy: [{ group: "asc" }, { rank: "asc" }] } }
      },
      reports: { orderBy: { createdAt: "desc" }, take: 1 }
    }
  });

  const top = safeJson<Array<{ name: string; percent: number }>>(person.topPsychotypes, []);
  const archetype = safeJson<{ name?: string; percent?: number }>(person.topArchetype, {});
  const dynamics = buildDynamics(person.sessions);
  return (
    <div className="grid gap-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="text-3xl font-semibold tracking-normal">{person.name}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{scenarioLabel(person.scenario)} · {person.email ?? "email не указан"} · {person.phone ?? "телефон не указан"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/app/people/${person.id}/report`}><Button variant="secondary">Отчет</Button></Link>
          <Link href={`/app/people/${person.id}/compare`}><Button variant="secondary">Сравнение</Button></Link>
          <Link href={`/app/people/${person.id}/chat`}><Button>AI-чат</Button></Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold">Карточка человека</h2>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-3">
              <Info label="Топ-3 психотипа" value={top.map((item) => item.name).join(", ") || "Нет данных"} />
              <Info label="Топ архетип" value={archetype.name ?? "Нет данных"} />
              <Info label="Fit score" value={person.fitScore?.toString() ?? "Нет данных"} />
              <Info label="Риск" value={riskLabel(person.riskLevel)} />
              <Info label="Уверенность" value={confidenceLabel(person.confidenceLevel)} />
              <Info label="Статус" value={statusLabel(person.status)} />
              <div className="md:col-span-3">
                <div className="text-xs font-medium uppercase text-muted-foreground">AI summary</div>
                <p className="mt-2 text-sm leading-6">{person.aiSummary ?? "Отчет еще не создан."}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold">История и динамика</h2>
            </CardHeader>
            <CardContent className="grid gap-3">
              {dynamics.length ? (
                <div className="grid gap-2 rounded-md border bg-slate-50 p-3 text-sm">
                  <div className="font-medium">Изменения с прошлого прохождения</div>
                  {dynamics.map((item) => (
                    <div key={item.label} className="flex items-center justify-between gap-3">
                      <span className="text-muted-foreground">{item.label}</span>
                      <span className={item.delta >= 0 ? "text-teal-800" : "text-red-700"}>
                        {item.delta >= 0 ? "+" : ""}{Math.round(item.delta)} п.п.
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}
              {person.sessions.map((session) => (
                <div key={session.id} className="grid gap-2 rounded-md border p-3 text-sm md:grid-cols-[1fr_auto] md:items-center">
                  <div>
                    <div>{session.completedAt?.toLocaleString("ru-RU")}</div>
                    <div className="mt-1 text-xs text-muted-foreground">{sessionTopLine(session)}</div>
                  </div>
                  <span className="text-muted-foreground">{confidenceLabel(session.confidenceLevel)}</span>
                </div>
              ))}
              {!person.sessions.length ? <div className="text-sm text-muted-foreground">Повторных прохождений пока нет.</div> : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold">Заметки</h2>
            </CardHeader>
            <CardContent className="grid gap-4">
              <PersonNoteForm personId={person.id} />
              <div className="grid gap-2">
                {person.notes.map((note) => (
                  <div key={note.id} className="rounded-md border bg-slate-50 p-3 text-sm">
                    <div className="text-xs text-muted-foreground">{note.author?.name ?? "Пользователь"} · {note.createdAt.toLocaleString("ru-RU")}</div>
                    <div className="mt-2 leading-6">{note.body}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid content-start gap-6">
          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold">Управление</h2>
            </CardHeader>
            <CardContent className="grid gap-4">
              <PersonStatusForm personId={person.id} currentStatus={person.status} />
              <PersonTagForm personId={person.id} />
              <DeletePersonButton personId={person.id} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold">Теги</h2>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {person.tags.map(({ tag }) => <Badge key={tag.id}>{tag.name}</Badge>)}
              {!person.tags.length ? <span className="text-sm text-muted-foreground">Нет тегов.</span> : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs font-medium uppercase text-muted-foreground">{label}</div>
      <div className="mt-2 text-sm font-medium">{value}</div>
    </div>
  );
}

type SessionWithResults = Awaited<ReturnType<typeof prisma.testSession.findMany>>[number] & {
  profileResults: Array<{ percent: number; category: { name: string }; group: string; rank: number }>;
};

function sessionTopLine(session: SessionWithResults) {
  const psychotypes = session.profileResults
    .filter((item) => item.group === "psychotype")
    .slice(0, 3)
    .map((item) => `${item.category.name} ${Math.round(item.percent)}%`);
  const archetype = session.profileResults.find((item) => item.group === "archetype");
  return `Топ: ${psychotypes.join(", ") || "нет данных"} · Архетип: ${archetype ? `${archetype.category.name} ${Math.round(archetype.percent)}%` : "нет данных"}`;
}

function buildDynamics(sessions: SessionWithResults[]) {
  const [current, previous] = sessions;
  if (!current || !previous) return [];
  const previousByName = new Map(previous.profileResults.map((item) => [item.category.name, item.percent]));
  return current.profileResults
    .map((item) => ({ label: item.category.name, delta: item.percent - (previousByName.get(item.category.name) ?? item.percent) }))
    .filter((item) => Math.abs(item.delta) >= 5)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, 5);
}
