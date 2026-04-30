import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <Card>
        <CardHeader>
          <h1 className="text-2xl font-semibold">Условия использования</h1>
        </CardHeader>
        <CardContent className="space-y-4 text-sm leading-6 text-slate-700">
          <p>Отчеты Archex являются вспомогательным инструментом для принятия решений и не заменяют интервью, проверку фактов и профессиональную оценку.</p>
          <p>Запрещено использовать результаты для дискриминации, медицинских выводов или публичного навешивания ярлыков.</p>
          <p>Владелец workspace отвечает за законность сбора согласий и корректное использование отчетов.</p>
        </CardContent>
      </Card>
    </main>
  );
}
