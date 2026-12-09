"use client";

import { useTranslations } from "next-intl";
import { blockRegistry } from "@/blocks";
import type { BlockInstance } from "@/blocks";
import { BlockRenderer } from "@/blocks/renderer";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  DiagramModeProvider,
  DiagramModeToggle,
} from "@/features/notes/components/note-reader-controls";

export function BlockPreview({
  title,
  topic,
  tags,
  blocks,
}: {
  title: string;
  topic: string;
  tags: string[];
  blocks: readonly BlockInstance[];
}) {
  const t = useTranslations("Studio");
  const hasDiagrams = blocks.some(
    (block) => blockRegistry.get(block.type)?.category === "visual"
  );

  return (
    <DiagramModeProvider>
      <article className="rounded-xl border border-border bg-card px-5 py-6 shadow-xs sm:px-8">
        <header className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="secondary">{topic}</Badge>
              {tags.map((tag) => (
                <Badge key={tag} variant="outline">
                  #{tag}
                </Badge>
              ))}
            </div>
            {hasDiagrams ? <DiagramModeToggle /> : null}
          </div>
          <h2 className="font-hand text-3xl font-bold leading-tight text-foreground">
            {title || t("previewUntitled")}
          </h2>
        </header>
        <Separator className="my-4" />
        {blocks.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("previewEmpty")}</p>
        ) : (
          <div className="space-y-4">
            <BlockRenderer blocks={blocks} />
          </div>
        )}
      </article>
    </DiagramModeProvider>
  );
}
