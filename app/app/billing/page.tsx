import { prisma } from "@/lib/db/prisma";
import { requireWorkspace } from "@/lib/auth/session";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default async function BillingPage() {
  const { workspace } = await requireWorkspace();
  const subscription = await prisma.subscription.findUnique({ where: { workspaceId: workspace.id } });

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-normal">Billing</h1>
        <p className="mt-2 text-sm text-muted-foreground">Абстрактный billing layer готов к подключению Stripe.</p>
      </div>
      <Card>
        <CardHeader><h2 className="text-lg font-semibold">Текущий план</h2></CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <div className="text-2xl font-semibold">{subscription?.plan ?? "private"}</div>
            <p className="mt-2 text-sm text-muted-foreground">Статус: {subscription?.status ?? "free"}</p>
          </div>
          <Button variant="secondary">Открыть портал оплаты</Button>
        </CardContent>
      </Card>
    </div>
  );
}
