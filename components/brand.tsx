import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg className={cn("h-9 w-9", className)} viewBox="0 0 64 64" role="img" aria-label="Archex">
      <defs>
        <linearGradient id="archex-mark" x1="8" x2="56" y1="56" y2="6" gradientUnits="userSpaceOnUse">
          <stop stopColor="#0f766e" />
          <stop offset="0.45" stopColor="#2dd4bf" />
          <stop offset="1" stopColor="#ccfbf1" />
        </linearGradient>
      </defs>
      <path
        fill="url(#archex-mark)"
        d="M38.8 6.5 58 57H45.2c-3.1-7.8-7.8-12-14-12h-8l4.7-11.3h4.7c3.5 0 6.2-2.8 6.2-6.3 0-3.3-2.7-6-6.1-6H23.4L30 6.5h8.8Z"
      />
      <path fill="url(#archex-mark)" d="M15.4 34.2h19.8a2.1 2.1 0 0 1 0 4.2H15.4a2.1 2.1 0 0 1 0-4.2Zm5.2-9.1h18.7a2.1 2.1 0 0 1 0 4.2H20.6a2.1 2.1 0 0 1 0-4.2Zm9.2-9h14.1a2.1 2.1 0 1 1 0 4.2H29.8a2.1 2.1 0 1 1 0-4.2Zm-19.9 27h24.5a2.1 2.1 0 1 1 0 4.2H9.9a2.1 2.1 0 0 1 0-4.2Z" opacity=".92" />
      <path fill="url(#archex-mark)" d="M16.8 51.5h11.9l-4.8 11.4H12l4.8-11.4Z" opacity=".78" />
      <circle cx="17.7" cy="27.2" r="2.6" fill="#5eead4" />
      <circle cx="13.9" cy="45.2" r="2.6" fill="#5eead4" />
    </svg>
  );
}

export function BrandLogo({ href = "/app/dashboard", compact = false }: { href?: string; compact?: boolean }) {
  return (
    <Link href={href} className="inline-flex items-center gap-3">
      <LogoMark />
      {!compact ? (
        <span className="font-semibold tracking-[0.18em] text-foreground">
          ARCHEX
        </span>
      ) : null}
    </Link>
  );
}
