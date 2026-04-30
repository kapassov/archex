import Link from "next/link";
import { redirect } from "next/navigation";
import { FileText, Link2, Plus, Users } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { requireWorkspace } from "@/lib/auth/session";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { confidenceLabel, riskLabel, scenarioLabel } from "@/lib/utils";

export default async function DashboardPage() {
  const { user, workspace } = await requireWorkspace();
  const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
  if (!dbUser?.onboardingCompleted) redirect("/app/onboarding");

  const [peopleCount, activeLinks, reportsCount, latestPeople, ownSession] = await Promise.all([
    prisma.person.count({ where: { workspaceId: workspace.id, deletedAt: null } }),
    prisma.assessmentLink.count({ where: { workspaceId: workspace.id, status: "active" } }),
    prisma.aIReport.count({ where: { workspaceId: workspace.id } }),
    prisma.person.findMany({
      where: { workspaceId: workspace.id, deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 5
    }),
    prisma.testSession.findFirst({
      where: { workspaceId: workspace.id, ownerUserId: user.id, subjectType: "owner", status: "completed" },
      orderBy: { completedAt: "desc" }
    })
  ]);

  return (
    <div className="grid gap-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="text-3xl font-semibold tracking-normal">Dashboard</h1>
          <p className="mt-2 text-sm text-muted-foreground">Быстрая картина по людям, ссылкам и отчетам.</p>
        </div>
        <Link href="/app/links/new">
          <Button>
            <Plus className="size-4" />
            Новая assessment-ссылка
          </Button>
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Metric title="Люди" value={peopleCount} icon={<Users className="size-5" />} />
        <Metric title="Активные ссылки" value={activeLinks} icon={<Link2 className="size-5" />} />
        <Metric title="AI-отчеты" value={reportsCount} icon={<FileText className="size-5" />} />
        <Metric title="Свой профиль" value={ownSession ? "Готов" : "Нет"} icon={<FileText className="size-5" />} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Последние люди</h2>
              <p className="text-sm text-muted-foreground">Новые прохождения и текущие риски.</p>
            </div>
            <Link href="/app/people" className="text-sm font-medium text-teal-800 hover:underline">
              Все люди
            </Link>
          </CardHeader>
          <CardContent className="grid gap-3">
            {latestPeople.length ? (
              latestPeople.map((person) => (
                <Link key={person.id} href={`/app/people/${person.id}`} className="grid gap-2 rounded-md border p-4 hover:bg-slate-50 md:grid-cols-[1fr_auto]">
                  <div>
                    <div className="font-medium">{person.name}</div>
                    <div className="text-sm text-muted-foreground">{scenarioLabel(person.scenario)}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge>{riskLabel(person.riskLevel)}</Badge>
                    <Badge>{confidenceLabel(person.confidenceLevel)}</Badge>
                  </div>
                </Link>
              ))
            ) : (
              <div className="rounded-md border border-dashed p-6 text-sm text-muted-foreground">Создайте ссылку и отправьте ее человеку, чтобы заполнить библиотеку.</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">Этичный слой</h2>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-6 text-slate-700">
            <p>Платформа описывает профиль, поведенческие паттерны и риск взаимодействия. Это не диагноз и не оценка человека как хорошего или плохого.</p>
            <p>Решения по найму, партнерству и управлению должны опираться на интервью, факты и контекст.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Metric({ title, value, icon }: { title: string; value: number | string; icon: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between">
        <div>
          <div className="text-sm text-muted-foreground">{title}</div>
          <div className="mt-2 text-2xl font-semibold">{value}</div>
        </div>
        <div className="rounded-md bg-teal-50 p-3 text-teal-800">{icon}</div>
      </CardContent>
    </Card>
  );
}
