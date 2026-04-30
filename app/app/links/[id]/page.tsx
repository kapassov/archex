import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { requireWorkspace } from "@/lib/auth/session";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CopyLinkButton } from "@/components/copy-link";
import { DisableLinkButton } from "@/components/action-buttons";
import { env } from "@/lib/env";
import { confidenceLabel, riskLabel, scenarioLabel } from "@/lib/utils";

export default async function LinkDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { workspace } = await requireWorkspace();
  const link = await prisma.assessmentLink.findFirst({
    where: { id, workspaceId: workspace.id },
    include: { people: { where: { deletedAt: null }, orderBy: { createdAt: "desc" } }, submissions: true }
  });
  if (!link) notFound();
  const url = `${env.appUrl}/assessment/${link.token}`;

  return (
    <div className="grid gap-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="text-3xl font-semibold tracking-normal">{link.title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{scenarioLabel(link.scenario)} · {link.aiRequest}</p>
        </div>
        <div className="flex gap-2">
          <CopyLinkButton url={url} />
          <DisableLinkButton linkId={link.id} />
        </div>
      </div>
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <h2 className="text-lg font-semibold">Статистика</h2>
          <Badge>{link.status}</Badge>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-4">
          <Info label="Просмотры" value={link.viewsCount.toString()} />
          <Info label="Начали" value={link.startedCount.toString()} />
          <Info label="Завершили" value={link.completedCount.toString()} />
          <Info label="Лимит" value={link.maxSubmissions?.toString() ?? "Без лимита"} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold">Люди по ссылке</h2>
        </CardHeader>
        <CardContent className="grid gap-3">
          {link.people.map((person) => (
            <Link key={person.id} href={`/app/people/${person.id}`} className="grid gap-2 rounded-md border p-4 hover:bg-slate-50 md:grid-cols-[1fr_auto]">
              <div>
                <div className="font-medium">{person.name}</div>
                <div className="text-sm text-muted-foreground">{person.createdAt.toLocaleString("ru-RU")}</div>
              </div>
              <div className="flex gap-2">
                <Badge>Fit {person.fitScore ?? "—"}</Badge>
                <Badge>{riskLabel(person.riskLevel)}</Badge>
                <Badge>{confidenceLabel(person.confidenceLevel)}</Badge>
              </div>
            </Link>
          ))}
          {!link.people.length ? <div className="text-sm text-muted-foreground">По ссылке еще никто не проходил тест.</div> : null}
        </CardContent>
      </Card>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs font-medium uppercase text-muted-foreground">{label}</div>
      <div className="mt-2 text-2xl font-semibold">{value}</div>
    </div>
  );
}
