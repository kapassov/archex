import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { requireWorkspace } from "@/lib/auth/session";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CopyLinkButton } from "@/components/copy-link";
import { env } from "@/lib/env";
import { scenarioLabel } from "@/lib/utils";

export default async function LinksPage() {
  const { workspace } = await requireWorkspace();
  const links = await prisma.assessmentLink.findMany({
    where: { workspaceId: workspace.id },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { submissions: true, people: true } } }
  });
  const baseUrl = env.appUrl;

  return (
    <div className="grid gap-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="text-3xl font-semibold tracking-normal">Assessment-ссылки</h1>
          <p className="mt-2 text-sm text-muted-foreground">Создание, статистика и управление прохождениями.</p>
        </div>
        <Link href="/app/links/new"><Button>Новая ссылка</Button></Link>
      </div>
      <div className="grid gap-4">
        {links.map((link) => {
          const url = `${baseUrl}/assessment/${link.token}`;
          return (
            <Card key={link.id}>
              <CardHeader className="flex-row items-start justify-between gap-4">
                <div>
                  <Link href={`/app/links/${link.id}`} className="text-lg font-semibold hover:underline">{link.title}</Link>
                  <p className="mt-2 text-sm text-muted-foreground">{scenarioLabel(link.scenario)} · {link.aiRequest}</p>
                </div>
                <Badge>{link.status}</Badge>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-[1fr_auto]">
                <div className="grid gap-2 text-sm text-muted-foreground md:grid-cols-4">
                  <span>Просмотры: {link.viewsCount}</span>
                  <span>Начали: {link.startedCount}</span>
                  <span>Завершили: {link.completedCount}</span>
                  <span>Люди: {link._count.people}</span>
                </div>
                <div className="flex gap-2">
                  <CopyLinkButton url={url} />
                  <Link href={`/app/links/${link.id}`}><Button variant="secondary">Открыть</Button></Link>
                </div>
              </CardContent>
            </Card>
          );
        })}
        {!links.length ? <Card><CardContent className="text-sm text-muted-foreground">Ссылок пока нет.</CardContent></Card> : null}
      </div>
    </div>
  );
}
