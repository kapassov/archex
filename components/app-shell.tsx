import Link from "next/link";
import { BarChart3, CreditCard, FileText, Link2, Settings, Users, UserRound } from "lucide-react";
import { LogoutButton } from "@/components/logout-button";
import { BrandLogo } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";

const nav = [
  { href: "/app/dashboard", label: "Dashboard", icon: BarChart3 },
  { href: "/app/people", label: "Люди", icon: Users },
  { href: "/app/links", label: "Ссылки", icon: Link2 },
  { href: "/app/reports", label: "Отчеты", icon: FileText },
  { href: "/app/my-profile", label: "Мой профиль", icon: UserRound },
  { href: "/app/settings", label: "Настройки", icon: Settings },
  { href: "/app/billing", label: "Billing", icon: CreditCard }
];

export function AppShell({ children, userName, workspaceName }: { children: React.ReactNode; userName?: string | null; workspaceName: string }) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[17rem_1fr]">
      <aside className="border-r bg-white/88 backdrop-blur">
        <div className="flex h-16 items-center border-b px-5">
          <BrandLogo />
        </div>
        <nav className="grid gap-1 p-3">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
              <item.icon className="size-4" />
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b bg-white/86 px-5 backdrop-blur">
          <div>
            <div className="text-sm font-semibold">{workspaceName}</div>
            <div className="text-xs text-muted-foreground">{userName ?? "Пользователь"}</div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LogoutButton />
          </div>
        </header>
        <div className="mx-auto w-full max-w-7xl p-5 lg:p-8">{children}</div>
      </main>
    </div>
  );
}
