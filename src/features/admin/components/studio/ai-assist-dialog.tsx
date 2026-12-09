"use client";

import { useId, useState, useTransition } from "react";
import { Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import type { BlockInstance } from "@/blocks";
import { BlockRenderer } from "@/blocks/renderer";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NOTE_LIMITS, ROUTES } from "@/config/constants";
import {
  mapAiFormatError,
  parseAiFormatResponse,
  type AiFormatErrorKey,
} from "@/features/admin/studio/ai-format";

async function requestFormat(
  rawNotes: string,
  title: string
): Promise<
  { ok: true; blocks: BlockInstance[] } | { ok: false; error: AiFormatErrorKey }
> {
  try {
    const response = await fetch(ROUTES.apiAiFormat, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(title ? { rawNotes, title } : { rawNotes }),
    });
    const payload: unknown = await response.json().catch(() => null);
    return parseAiFormatResponse(payload);
  } catch {
    return { ok: false, error: mapAiFormatError(null) };
  }
}

export function AiAssistDialog({
  title,
  onInsert,
}: {
  title: string;
  onInsert: (blocks: BlockInstance[]) => void;
}) {
  const t = useTranslations("Studio");
  const notesId = useId();
  const [open, setOpen] = useState(false);
  const [rawNotes, setRawNotes] = useState("");
  const [preview, setPreview] = useState<BlockInstance[] | null>(null);
  const [errorKey, setErrorKey] = useState<AiFormatErrorKey | null>(null);
  const [isPending, startTransition] = useTransition();

  function reset() {
    setRawNotes("");
    setPreview(null);
    setErrorKey(null);
  }

  function handleFormat() {
    setErrorKey(null);
    setPreview(null);
    startTransition(async () => {
      const result = await requestFormat(rawNotes, title);
      if (result.ok) setPreview(result.blocks);
      else setErrorKey(result.error);
    });
  }

  function handleInsert() {
    if (!preview) return;
    onInsert(preview);
    setOpen(false);
    reset();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-w-[110px] justify-center"
          />
        }
      >
        <Sparkles className="size-4" strokeWidth={1.75} />
        {t("aiAssistAction")}
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("aiAssistTitle")}</DialogTitle>
          <DialogDescription>{t("aiAssistDescription")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor={notesId}>{t("aiRawNotesLabel")}</Label>
          <Textarea
            id={notesId}
            value={rawNotes}
            maxLength={NOTE_LIMITS.rawNotesMax}
            className="max-h-60 min-h-32"
            onChange={(event) => setRawNotes(event.target.value)}
          />
        </div>
        <p
          role="alert"
          className="min-h-4 text-sm text-destructive"
        >
          {errorKey ? t(errorKey) : ""}
        </p>
        {preview ? (
          <div className="space-y-2">
            <p className="text-sm font-medium">{t("aiPreviewLabel")}</p>
            <div className="max-h-72 space-y-4 overflow-y-auto rounded-lg border border-border bg-card p-4">
              <BlockRenderer blocks={preview} />
            </div>
          </div>
        ) : null}
        <DialogFooter>
          <DialogClose
            render={
              <Button type="button" variant="outline" onClick={reset} />
            }
          >
            {t("cancel")}
          </DialogClose>
          <Button
            type="button"
            variant="secondary"
            disabled={isPending || rawNotes.trim() === ""}
            onClick={handleFormat}
            className="min-w-[110px] justify-center"
          >
            {isPending ? t("aiFormatting") : t("aiFormatAction")}
          </Button>
          <Button
            type="button"
            disabled={!preview || preview.length === 0}
            onClick={handleInsert}
            className="min-w-[110px] justify-center"
          >
            {t("aiInsertAction")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
