"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field, inputClass, selectClass, textareaClass } from "@/components/ui/field";

export function PersonNoteForm({ personId }: { personId: string }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          setError("");
          const response = await fetch(`/api/people/${personId}/notes`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ body })
          });
          const payload = await response.json();
          if (!response.ok || !payload.ok) {
            setError(payload.error ?? "Не удалось добавить заметку.");
            return;
          }
          setBody("");
          router.refresh();
        });
      }}
    >
      <textarea className={textareaClass} value={body} onChange={(event) => setBody(event.target.value)} placeholder="Добавьте наблюдение, контекст интервью или договоренность." />
      {error ? <div className="text-xs text-red-600">{error}</div> : null}
      <Button className="justify-self-start" variant="secondary" disabled={pending}>{pending ? "Сохраняем..." : "Добавить заметку"}</Button>
    </form>
  );
}

export function PersonStatusForm({ personId, currentStatus }: { personId: string; currentStatus: string }) {
  const router = useRouter();
  const [status, setStatus] = useState(currentStatus);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          await fetch(`/api/people/${personId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status })
          });
          router.refresh();
        });
      }}
    >
      <Field label="Статус">
        <select className={selectClass} name="status" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="new">Новый</option>
          <option value="reviewing">В рассмотрении</option>
          <option value="hired">Нанят</option>
          <option value="declined">Отказ</option>
          <option value="partner">Партнер</option>
          <option value="client">Клиент</option>
          <option value="archived">Архив</option>
        </select>
      </Field>
      <Button variant="secondary" disabled={pending}>{pending ? "Сохраняем..." : "Сохранить статус"}</Button>
    </form>
  );
}

export function PersonTagForm({ personId }: { personId: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!name.trim()) return;
        startTransition(async () => {
          await fetch(`/api/people/${personId}/tags`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name })
          });
          setName("");
          router.refresh();
        });
      }}
    >
      <Field label="Тег">
        <input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} placeholder="например: финансы" />
      </Field>
      <Button variant="secondary" disabled={pending}>{pending ? "Добавляем..." : "Добавить тег"}</Button>
    </form>
  );
}

export function DeletePersonButton({ personId }: { personId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="danger"
      disabled={pending}
      onClick={() => {
        const confirmed = window.confirm("Удалить персональные данные человека? Это действие обезличит карточку.");
        if (!confirmed) return;
        startTransition(async () => {
          await fetch(`/api/people/${personId}`, { method: "DELETE" });
          router.push("/app/people");
          router.refresh();
        });
      }}
    >
      {pending ? "Удаляем..." : "Удалить персональные данные"}
    </Button>
  );
}
