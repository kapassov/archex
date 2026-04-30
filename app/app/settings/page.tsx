import { prisma } from "@/lib/db/prisma";
import { requireWorkspace } from "@/lib/auth/session";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default async function SettingsPage() {
  const { workspace } = await requireWorkspace();
  const [members, auditLogs] = await Promise.all([
    prisma.workspaceMember.findMany({
      where: { workspaceId: workspace.id },
      include: { user: true },
      orderBy: { createdAt: "asc" }
    }),
    prisma.auditLog.findMany({
      where: { workspaceId: workspace.id },
      orderBy: { createdAt: "desc" },
      take: 12,
      include: { user: true }
    })
  ]);

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-normal">Настройки</h1>
        <p className="mt-2 text-sm text-muted-foreground">Workspace, участники, приватность, экспорт и удаление данных.</p>
      </div>
      <Card>
        <CardHeader><h2 className="text-lg font-semibold">Workspace</h2></CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <Info label="Название" value={workspace.name} />
          <Info label="Тип" value={workspace.type} />
          <Info label="Создан" value={workspace.createdAt.toLocaleDateString("ru-RU")} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader><h2 className="text-lg font-semibold">Участники</h2></CardHeader>
        <CardContent className="grid gap-3">
          {members.map((member) => (
            <div key={member.id} className="flex items-center justify-between rounded-md border p-3 text-sm">
              <span>{member.user.name ?? member.user.email}</span>
              <span className="text-muted-foreground">{member.role}</span>
            </div>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><h2 className="text-lg font-semibold">Данные и безопасность</h2></CardHeader>
        <CardContent className="space-y-4 text-sm leading-6">
          <p>Приватные отчеты доступны только участникам workspace. Действия с отчетами, ссылками, экспортом и удалением пишутся в audit log.</p>
          <div className="flex flex-wrap gap-2">
            <Link href="/api/export"><Button variant="secondary">Экспортировать JSON</Button></Link>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><h2 className="text-lg font-semibold">Audit log</h2></CardHeader>
        <CardContent className="grid gap-2">
          {auditLogs.map((log) => (
            <div key={log.id} className="grid gap-1 rounded-md border p-3 text-sm md:grid-cols-[12rem_1fr_auto] md:items-center">
              <span className="text-muted-foreground">{log.createdAt.toLocaleString("ru-RU")}</span>
              <span>{log.action} {log.entityType ? `· ${log.entityType}` : ""}</span>
              <span className="text-muted-foreground">{log.user?.email ?? "system"}</span>
            </div>
          ))}
        </CardContent>
      </Card>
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
