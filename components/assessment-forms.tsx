"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field, inputClass, selectClass } from "@/components/ui/field";
import { Questionnaire, type QuestionItem } from "@/components/test-form";

export function AssessmentStartForm({ token }: { token: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        setError("");
        startTransition(async () => {
          const response = await fetch(`/api/assessment/${token}/start`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: form.get("name"),
              age: form.get("age"),
              gender: form.get("gender"),
              email: form.get("email"),
              phone: form.get("phone"),
              consent: form.get("consent") === "on"
            })
          });
          const payload = await response.json();
          if (!response.ok || !payload.ok) {
            setError(payload.error ?? "Не удалось начать тест.");
            return;
          }
          router.push(`/assessment/${token}/test?submission=${payload.submissionId}`);
        });
      }}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Имя">
          <input className={inputClass} name="name" required />
        </Field>
        <Field label="Возраст">
          <input className={inputClass} name="age" type="number" min={12} max={100} />
        </Field>
        <Field label="Гендер">
          <select className={selectClass} name="gender" defaultValue="male">
            <option value="male">Мужской</option>
            <option value="female">Женский</option>
          </select>
        </Field>
        <Field label="Email">
          <input className={inputClass} name="email" type="email" />
        </Field>
        <Field label="Телефон" className="md:col-span-2">
          <input className={inputClass} name="phone" />
        </Field>
      </div>
      <label className="flex items-start gap-3 rounded-md border bg-slate-50 p-4 text-sm">
        <input className="mt-1" type="checkbox" name="consent" required />
        <span>Я согласен на обработку данных для построения профиля и понимаю, что платформа не ставит медицинские диагнозы.</span>
      </label>
      {error ? <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div> : null}
      <div className="flex items-center justify-between gap-4">
        <Link href="/privacy" className="text-sm text-muted-foreground hover:underline">
          Политика приватности
        </Link>
        <Button disabled={pending}>{pending ? "Запускаем..." : "Начать тест"}</Button>
      </div>
    </form>
  );
}

export function AssessmentTestForm({
  token,
  submissionId,
  questions
}: {
  token: string;
  submissionId: string;
  questions: QuestionItem[];
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="grid gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const answers = Array.from(form.entries())
          .filter(([key]) => key.startsWith("answer_"))
          .map(([key, value]) => ({
            questionId: Number(key.replace("answer_", "")),
            value: Number(value)
          }));

        setError("");
        startTransition(async () => {
          const response = await fetch(`/api/assessment/${token}/submit`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ submissionId, answers })
          });
          const payload = await response.json();
          if (!response.ok || !payload.ok) {
            setError(payload.error ?? "Не удалось завершить тест.");
            return;
          }
          router.push(`/assessment/${token}/complete?submission=${submissionId}`);
        });
      }}
    >
      <Questionnaire questions={questions} />
      {error ? <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div> : null}
      <Button className="justify-self-end" disabled={pending}>{pending ? "Сохраняем..." : "Завершить тест"}</Button>
    </form>
  );
}
