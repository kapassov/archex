import { cn } from "@/lib/utils";

export function Field({
  label,
  children,
  hint,
  className
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <label className={cn("grid gap-2 text-sm font-medium text-foreground", className)}>
      <span>{label}</span>
      {children}
      {hint ? <span className="text-xs font-normal text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

export const inputClass =
  "focus-ring h-10 rounded-md border bg-white px-3 text-sm text-foreground placeholder:text-muted-foreground";

export const textareaClass =
  "focus-ring min-h-24 rounded-md border bg-white px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground";

export const selectClass = "focus-ring h-10 rounded-md border bg-white px-3 text-sm text-foreground";
