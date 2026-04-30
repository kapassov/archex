import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <Card>
        <CardHeader>
          <h1 className="text-2xl font-semibold">Политика приватности</h1>
        </CardHeader>
        <CardContent className="space-y-4 text-sm leading-6 text-slate-700">
          <p>Archex хранит персональные данные, ответы теста, заметки владельца и AI-отчеты только в рамках workspace владельца.</p>
          <p>Платформа не является медицинской диагностикой. Данные используются для анализа поведенческих паттернов и рекомендаций по взаимодействию.</p>
          <p>Пользователь может запросить экспорт или удаление данных. Важные действия фиксируются в audit log.</p>
        </CardContent>
      </Card>
    </main>
  );
}
