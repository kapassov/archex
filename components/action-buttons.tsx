"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { RefreshCw, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export function DisableLinkButton({ linkId }: { linkId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="secondary"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await fetch(`/api/assessment-links/${linkId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "disabled" })
          });
          router.refresh();
        })
      }
    >
      <XCircle className="size-4" />
      {pending ? "Отключаем..." : "Отключить"}
    </Button>
  );
}

export function RegenerateReportButton({ personId, label = "Перегенерировать" }: { personId: string; label?: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <div className="grid gap-2">
      <Button
        type="button"
        variant="secondary"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setError("");
            const response = await fetch(`/api/people/${personId}/regenerate`, { method: "POST" });
            const payload = await response.json();
            if (!response.ok || !payload.ok) {
              setError(payload.error ?? "Не удалось обновить отчет.");
              return;
            }
            router.refresh();
          })
        }
      >
        <RefreshCw className="size-4" />
        {pending ? "Генерируем..." : label}
      </Button>
      {error ? <div className="text-xs text-red-600">{error}</div> : null}
    </div>
  );
}
