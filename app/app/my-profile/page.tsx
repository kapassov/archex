import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { requireWorkspace } from "@/lib/auth/session";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MetricBar } from "@/components/ui/metric-bar";
import { confidenceLabel } from "@/lib/utils";

export default async function MyProfilePage() {
  const { user, workspace } = await requireWorkspace();
  const session = await prisma.testSession.findFirst({
    where: { workspaceId: workspace.id, ownerUserId: user.id, subjectType: "owner", status: "completed" },
    orderBy: { completedAt: "desc" },
    include: {
      profileResults: { include: { category: true }, orderBy: [{ group: "asc" }, { rank: "asc" }] },
      traitResults: true,
      riskProfile: true
    }
  });
  const history = await prisma.testSession.findMany({
    where: { workspaceId: workspace.id, ownerUserId: user.id, subjectType: "owner", status: "completed" },
    orderBy: { completedAt: "desc" },
    take: 8
  });

  if (!session) {
    return (
      <Card>
        <CardHeader>
          <h1 className="text-2xl font-semibold">Мой профиль</h1>
        </CardHeader>
        <CardContent>
          <p className="mb-4 text-sm text-muted-foreground">Сначала пройдите собственный тест, чтобы включить сравнение с другими людьми.</p>
          <Link href="/app/onboarding">
            <Button>Пройти тест</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const psychotypes = session.profileResults.filter((result) => result.group === "psychotype");
  const archetypes = session.profileResults.filter((result) => result.group === "archetype");

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-normal">Мой профиль</h1>
        <p className="mt-2 text-sm text-muted-foreground">Уверенность анализа: {confidenceLabel(session.confidenceLevel)}</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <ProfileCard title="Психотипы" items={psychotypes} />
        <ProfileCard title="Архетипы" items={archetypes} />
      </div>
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold">Derived traits</h2>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          {session.traitResults.map((trait) => (
            <MetricBar key={trait.id} label={trait.trait} value={trait.score} />
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold">История прохождений</h2>
        </CardHeader>
        <CardContent className="grid gap-2 text-sm">
          {history.map((item) => (
            <div key={item.id} className="flex items-center justify-between rounded-md border p-3">
              <span>{item.completedAt?.toLocaleString("ru-RU")}</span>
              <span className="text-muted-foreground">{confidenceLabel(item.confidenceLevel)}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function ProfileCard({ title, items }: { title: string; items: Array<{ id: string; category: { name: string }; percent: number }> }) {
  return (
    <Card>
      <CardHeader>
        <h2 className="text-lg font-semibold">{title}</h2>
      </CardHeader>
      <CardContent className="grid gap-4">
        {items.map((item) => (
          <MetricBar key={item.id} label={item.category.name} value={item.percent} />
        ))}
      </CardContent>
    </Card>
  );
}
