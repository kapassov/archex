import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { LoginForm } from "@/components/auth-forms";
import { BrandLogo } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-5">
      <div className="fixed right-5 top-5"><ThemeToggle /></div>
      <Card className="w-full max-w-md">
        <CardHeader>
          <BrandLogo href="/" />
          <h1 className="text-2xl font-semibold">Вход в Archex</h1>
          <p className="mt-2 text-sm text-muted-foreground">После входа вы попадете сразу в рабочий dashboard.</p>
        </CardHeader>
        <CardContent>
          <LoginForm />
          <div className="mt-5 flex justify-between text-sm">
            <Link href="/register" className="text-teal-800 hover:underline">
              Создать аккаунт
            </Link>
            <Link href="/forgot-password" className="text-muted-foreground hover:underline">
              Забыли пароль?
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
