"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Gender, QuestionBlock } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Field, inputClass, selectClass } from "@/components/ui/field";

export type QuestionItem = {
  id: number;
  text: string;
  block: QuestionBlock;
  categoryName: string;
};

const EMPTY_QUESTIONS: QuestionItem[] = [];

export function SelfTestForm({
  questions = EMPTY_QUESTIONS,
  initialName
}: {
  questions?: QuestionItem[];
  initialName?: string | null;
}) {
  const router = useRouter();
  const [gender, setGender] = useState<Gender>("male");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const safeQuestions = Array.isArray(questions) ? questions : EMPTY_QUESTIONS;
  const visibleQuestions = useMemo(
    () => safeQuestions.filter((question) => question.block === "psychotype_short" || question.block === (gender === "female" ? "female_archetype" : "male_archetype")),
    [safeQuestions, gender]
  );

  return (
    <form
      className="grid gap-6"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const answers = Array.from(form.entries())
          .filter(([key]) => key.startsWith("answer_"))
          .map(([key, value]) => ({
            questionId: Number(key.replace("answer_", "")),
            value: Number(value)
          }));
        setError("");
        setPending(true);
        try {
          const response = await fetch("/api/onboarding/self-test", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: form.get("name"),
              roleTitle: form.get("roleTitle"),
              gender: form.get("gender"),
              answers
            })
          });
          const payload = await response.json();
          if (!response.ok || !payload.ok) {
            setError(payload.error ?? "Не удалось сохранить профиль.");
            return;
          }
          router.push("/app/my-profile");
          router.refresh();
        } finally {
          setPending(false);
        }
      }}
    >
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Имя">
          <input className={inputClass} name="name" defaultValue={initialName ?? ""} required />
        </Field>
        <Field label="Роль">
          <select className={selectClass} name="roleTitle" defaultValue="entrepreneur">
            <option value="entrepreneur">Предприниматель</option>
            <option value="leader">Руководитель</option>
            <option value="hr">HR</option>
            <option value="expert">Эксперт</option>
            <option value="other">Другое</option>
          </select>
        </Field>
        <Field label="Гендер">
          <select className={selectClass} name="gender" value={gender} onChange={(event) => setGender(event.target.value as Gender)}>
            <option value="male">Мужской</option>
            <option value="female">Женский</option>
          </select>
        </Field>
      </div>
      <Questionnaire questions={visibleQuestions} />
      {error ? <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div> : null}
      <Button className="justify-self-start" disabled={pending}>{pending ? "Строим профиль..." : "Завершить тест и построить профиль"}</Button>
    </form>
  );
}

export function Questionnaire({ questions }: { questions: QuestionItem[] }) {
  const safeQuestions = Array.isArray(questions) ? questions : EMPTY_QUESTIONS;
  const [answered, setAnswered] = useState<Record<number, true>>({});
  const answeredCount = Object.keys(answered).length;
  const progress = safeQuestions.length ? Math.round((answeredCount / safeQuestions.length) * 100) : 0;

  if (!safeQuestions.length) {
    return <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Вопросы теста не загружены. Проверьте seed-data и подключение к базе.</div>;
  }

  return (
    <div className="grid gap-3">
      <div className="sticky top-16 z-10 rounded-lg border bg-white/90 p-3 shadow-soft backdrop-blur">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">Прогресс теста</span>
          <span className="text-muted-foreground">{answeredCount}/{safeQuestions.length} · {progress}%</span>
        </div>
        <div className="mt-2 h-2 rounded-full bg-muted">
          <div className="h-2 rounded-full bg-teal-600 transition-all" style={{ width: `${progress}%` }} />
        </div>
      </div>
      {safeQuestions.map((question, index) => (
        <div key={question.id} className="rounded-lg border bg-white p-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-xs font-medium uppercase text-muted-foreground">
                {index + 1}. {question.categoryName}
              </div>
              <div className="mt-1 text-sm font-medium leading-6">{question.text}</div>
            </div>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            {[
              ["1", "Да"],
              ["0.5", "Возможно"],
              ["0", "Нет"]
            ].map(([value, label]) => (
              <label key={value} className="flex cursor-pointer items-center gap-2 rounded-md border bg-slate-50 px-3 py-2 text-sm hover:bg-white">
                <input required type="radio" name={`answer_${question.id}`} value={value} onChange={() => setAnswered((items) => ({ ...items, [question.id]: true }))} />
                {label}
              </label>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
