import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/brand";

export default async function HomePage() {
  const session = await getSession();
  if (session?.user?.id) redirect("/app/dashboard");

  return (
    <main className="flex min-h-screen items-center justify-center p-5">
      <Card className="w-full max-w-4xl overflow-hidden">
        <div className="grid md:grid-cols-[1.1fr_0.9fr]">
          <section className="bg-slate-950 p-8 text-white">
            <div className="[&_*]:text-white">
              <BrandLogo href="/" />
            </div>
            <div className="mt-8 text-sm font-medium text-teal-200">Private SaaS</div>
            <h1 className="mt-5 max-w-xl text-4xl font-semibold tracking-normal">Кабинет для понимания людей в бизнес- и личных сценариях</h1>
            <p className="mt-4 max-w-lg text-sm leading-6 text-slate-300">
              Профили, поведенческие паттерны, AI-отчеты, сравнения и библиотека людей. Без медицинских диагнозов и ярлыков.
            </p>
            <div className="mt-8 flex gap-3">
              <Link href="/login">
                <Button>Войти</Button>
              </Link>
              <Link href="/register">
                <Button variant="secondary">Регистрация</Button>
              </Link>
            </div>
          </section>
          <section className="p-8">
            <div className="grid gap-4 text-sm">
              {["Собственный профиль владельца", "Assessment-ссылки под запрос", "AI-отчеты и risk profile", "Сравнение «я и он»", "CRM-библиотека людей", "Interview Kit и AI-чат"].map((item) => (
                <div key={item} className="rounded-md border bg-slate-50 px-4 py-3 font-medium">
                  {item}
                </div>
              ))}
            </div>
          </section>
        </div>
      </Card>
    </main>
  );
}
