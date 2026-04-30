import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { RegisterForm } from "@/components/auth-forms";
import { BrandLogo } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-5">
      <div className="fixed right-5 top-5"><ThemeToggle /></div>
      <Card className="w-full max-w-md">
        <CardHeader>
          <BrandLogo href="/" />
          <h1 className="text-2xl font-semibold">Регистрация</h1>
          <p className="mt-2 text-sm text-muted-foreground">Создадим личный workspace и проведем через собственный профиль.</p>
        </CardHeader>
        <CardContent>
          <RegisterForm />
          <p className="mt-5 text-sm text-muted-foreground">
            Уже есть аккаунт?{" "}
            <Link href="/login" className="text-teal-800 hover:underline">
              Войти
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
