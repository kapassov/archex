"use client";

import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CopyLinkButton({ url }: { url: string }) {
  return (
    <Button type="button" variant="secondary" onClick={() => navigator.clipboard.writeText(url)}>
      <Copy className="size-4" />
      Копировать
    </Button>
  );
}
