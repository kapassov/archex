"use client";

import { useState, useTransition } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        startTransition(async () => {
          setError("");
          const result = await signIn("credentials", {
            redirect: false,
            email: form.get("email"),
            password: form.get("password")
          });
          if (result?.error) {
            setError("Неверный email или пароль.");
            return;
          }
          router.push("/app/dashboard");
          router.refresh();
        });
      }}
    >
      <Field label="Email">
        <input className={inputClass} name="email" type="email" required autoComplete="email" />
      </Field>
      <Field label="Пароль">
        <input className={inputClass} name="password" type="password" required autoComplete="current-password" />
      </Field>
      {error ? <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div> : null}
      <Button disabled={pending}>{pending ? "Входим..." : "Войти"}</Button>
    </form>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        startTransition(async () => {
          setError("");
          const response = await fetch("/api/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: form.get("name"),
              email: form.get("email"),
              password: form.get("password")
            })
          });
          const payload = await response.json();
          if (!response.ok) {
            setError(payload.error ?? "Не удалось зарегистрироваться.");
            return;
          }
          await signIn("credentials", {
            redirect: false,
            email: form.get("email"),
            password: form.get("password")
          });
          router.push("/app/onboarding");
          router.refresh();
        });
      }}
    >
      <Field label="Имя">
        <input className={inputClass} name="name" required autoComplete="name" />
      </Field>
      <Field label="Email">
        <input className={inputClass} name="email" type="email" required autoComplete="email" />
      </Field>
      <Field label="Пароль" hint="Минимум 8 символов.">
        <input className={inputClass} name="password" type="password" required minLength={8} autoComplete="new-password" />
      </Field>
      {error ? <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div> : null}
      <Button disabled={pending}>{pending ? "Создаем..." : "Создать аккаунт"}</Button>
    </form>
  );
}
