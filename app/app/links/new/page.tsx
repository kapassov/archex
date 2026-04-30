import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { NewLinkForm } from "@/components/new-link-form";

export default function NewLinkPage() {
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-normal">Новая assessment-ссылка</h1>
        <p className="mt-2 text-sm text-muted-foreground">Создайте контекст, под который AI будет анализировать профиль человека.</p>
      </div>
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold">Параметры оценки</h2>
        </CardHeader>
        <CardContent>
          <NewLinkForm />
        </CardContent>
      </Card>
    </div>
  );
}
