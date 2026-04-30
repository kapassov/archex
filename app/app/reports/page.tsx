import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { requireWorkspace } from "@/lib/auth/session";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { confidenceLabel, riskLabel } from "@/lib/utils";

export default async function ReportsPage() {
  const { workspace } = await requireWorkspace();
  const [reports, comparisons, kits] = await Promise.all([
    prisma.aIReport.findMany({ where: { workspaceId: workspace.id }, orderBy: { createdAt: "desc" }, take: 50, include: { person: true } }),
    prisma.comparisonReport.findMany({ where: { workspaceId: workspace.id }, orderBy: { createdAt: "desc" }, take: 20, include: { person: true } }),
    prisma.interviewKit.findMany({ where: { workspaceId: workspace.id }, orderBy: { createdAt: "desc" }, take: 20, include: { person: true } })
  ]);

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-normal">История отчетов</h1>
        <p className="mt-2 text-sm text-muted-foreground">Все AI-отчеты, сравнения и interview kits в workspace.</p>
      </div>
      <Card>
        <CardHeader><h2 className="text-lg font-semibold">AI-отчеты</h2></CardHeader>
        <CardContent className="grid gap-3">
          {reports.map((report) => (
            <Link key={report.id} href={`/app/people/${report.personId}/report`} className="grid gap-2 rounded-md border p-4 hover:bg-slate-50 md:grid-cols-[1fr_auto]">
              <div>
                <div className="font-medium">{report.person.name}</div>
                <div className="text-sm text-muted-foreground">{report.summary}</div>
              </div>
              <div className="flex gap-2">
                <Badge>Fit {report.fitScore}</Badge>
                <Badge>{riskLabel(report.riskLevel)}</Badge>
                <Badge>{confidenceLabel(report.confidenceLevel)}</Badge>
              </div>
            </Link>
          ))}
        </CardContent>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><h2 className="text-lg font-semibold">Сравнения</h2></CardHeader>
          <CardContent className="grid gap-3">
            {comparisons.map((item) => (
              <Link key={item.id} href={`/app/people/${item.personId}/compare`} className="flex items-center justify-between rounded-md border p-3 text-sm hover:bg-slate-50">
                <span>{item.person.name}</span>
                <Badge>{item.compatibilityScore}</Badge>
              </Link>
            ))}
            {!comparisons.length ? <span className="text-sm text-muted-foreground">Сравнений пока нет.</span> : null}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><h2 className="text-lg font-semibold">Interview Kit</h2></CardHeader>
          <CardContent className="grid gap-3">
            {kits.map((item) => (
              <Link key={item.id} href={`/app/people/${item.personId}/report`} className="flex items-center justify-between rounded-md border p-3 text-sm hover:bg-slate-50">
                <span>{item.person.name}</span>
                <Badge>{item.verdict}</Badge>
              </Link>
            ))}
            {!kits.length ? <span className="text-sm text-muted-foreground">Interview kits появятся для сценариев найма.</span> : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
