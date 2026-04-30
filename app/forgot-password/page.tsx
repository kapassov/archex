import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-5">
      <Card className="w-full max-w-md">
        <CardHeader>
          <h1 className="text-2xl font-semibold">Восстановление пароля</h1>
          <p className="mt-2 text-sm text-muted-foreground">В production здесь подключается почтовый провайдер. Токены уже предусмотрены в БД.</p>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4">
            <Field label="Email">
              <input className={inputClass} type="email" name="email" required />
            </Field>
            <Button>Отправить ссылку</Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
