"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field, inputClass, selectClass, textareaClass } from "@/components/ui/field";

export function NewLinkForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        setError("");
        startTransition(async () => {
          const response = await fetch("/api/assessment-links", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: form.get("title"),
              scenario: form.get("scenario"),
              expiresAt: form.get("expiresAt"),
              maxSubmissions: form.get("maxSubmissions"),
              aiRequest: form.get("aiRequest"),
              context: form.get("context"),
              compareWithOwner: form.get("compareWithOwner") === "on",
              allowParticipantSummary: form.get("allowParticipantSummary") === "on",
              privacy: form.get("privacy"),
              tags: form.get("tags")
            })
          });
          const payload = await response.json();
          if (!response.ok || !payload.ok) {
            setError(payload.error ?? "Не удалось создать ссылку.");
            return;
          }
          router.push(`/app/links/${payload.id}`);
          router.refresh();
        });
      }}
    >
      <Field label="Название оценки">
        <input className={inputClass} name="title" required placeholder="Например: Операционный директор" />
      </Field>
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Сценарий">
          <select className={selectClass} name="scenario" defaultValue="hiring">
            <option value="hiring">Найм</option>
            <option value="partnership">Партнерство</option>
            <option value="employee">Сотрудник</option>
            <option value="client">Клиент</option>
            <option value="personal">Личные отношения</option>
            <option value="self_knowledge">Самопознание</option>
            <option value="other">Другое</option>
          </select>
        </Field>
        <Field label="Срок действия">
          <input className={inputClass} name="expiresAt" type="datetime-local" />
        </Field>
        <Field label="Лимит прохождений">
          <input className={inputClass} name="maxSubmissions" type="number" min={1} placeholder="без лимита" />
        </Field>
      </div>
      <Field label="Свободный AI-запрос">
        <textarea className={textareaClass} name="aiRequest" required placeholder="Я рассматриваю этого человека как..." />
      </Field>
      <Field label="Контекст">
        <textarea className={textareaClass} name="context" required placeholder="Описание бизнеса, роли, ожиданий, рисков и ситуации." />
      </Field>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="flex items-center gap-3 rounded-md border bg-slate-50 p-4 text-sm">
          <input type="checkbox" name="compareWithOwner" defaultChecked />
          Сравнить с моим профилем
        </label>
        <label className="flex items-center gap-3 rounded-md border bg-slate-50 p-4 text-sm">
          <input type="checkbox" name="allowParticipantSummary" />
          Показать проходящему краткий результат
        </label>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Приватность">
          <select className={selectClass} name="privacy" defaultValue="private">
            <option value="private">Только владелец</option>
            <option value="workspace">Workspace</option>
          </select>
        </Field>
        <Field label="Теги">
          <input className={inputClass} name="tags" placeholder="найм, топ-роль, финансы" />
        </Field>
      </div>
      {error ? <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div> : null}
      <Button className="justify-self-start" disabled={pending}>{pending ? "Создаем..." : "Создать ссылку"}</Button>
    </form>
  );
}
