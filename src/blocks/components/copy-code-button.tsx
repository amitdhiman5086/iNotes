"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { COPY_FEEDBACK_MS } from "@/config/constants";

export function CopyCodeButton({ code }: { code: string }) {
  const t = useTranslations("Blocks");
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), COPY_FEEDBACK_MS);
    } catch {
      toast.error(t("codeCopyError"));
    }
  }

  const label = copied ? t("codeCopied") : t("codeCopy");

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      title={label}
      onClick={handleCopy}
    >
      {copied ? (
        <Check className="size-4 text-primary" strokeWidth={1.75} />
      ) : (
        <Copy className="size-4" strokeWidth={1.75} />
      )}
    </Button>
  );
}
