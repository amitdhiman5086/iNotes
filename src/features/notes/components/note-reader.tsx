import type { ReactNode } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowLeft } from "lucide-react";
import { blockRegistry } from "@/blocks";
import { getDiagramStyleMode } from "@/blocks/definitions/arrow-flow";
import { BlockRenderer } from "@/blocks/renderer";
import {
  CopyShareButton,
  DiagramModeProvider,
  DiagramModeToggle,
} from "@/features/notes/components/note-reader-controls";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ROUTES } from "@/config/constants";
import { toIsoDate } from "@/features/notes/format";
import type { ReaderNote } from "@/features/notes/types";

export function NoteReader({
  note,
  breadcrumbs,
}: {
  note: ReaderNote;
  breadcrumbs?: ReactNode;
}) {
  const tNoteReader = useTranslations("NoteReader");
  const diagramBlocks = note.blocks.filter(
    (block) => blockRegistry.get(block.type)?.category === "visual",
  );
  const hasDiagrams = diagramBlocks.length > 0;

  const content = (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      {breadcrumbs ? <div className="mb-4">{breadcrumbs}</div> : null}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href={ROUTES.home}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          <ArrowLeft className="size-4" strokeWidth={1.75} />
          {tNoteReader("allNotes")}
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {hasDiagrams ? <DiagramModeToggle /> : null}
          <CopyShareButton slug={note.slug} />
        </div>
      </div>

      <article className="rounded-xl border border-border bg-card px-5 py-7 shadow-xs sm:px-10 sm:py-9">
        <header className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="secondary">{note.topic}</Badge>
              {note.tags.map((tag) => (
                <Badge key={tag} variant="outline">
                  #{tag}
                </Badge>
              ))}
            </div>
            <time dateTime={note.updatedAt} className="font-mono">
              {toIsoDate(note.updatedAt)}
            </time>
          </div>

          <h1 className="font-hand text-4xl font-bold leading-tight text-foreground sm:text-5xl">
            {note.title}
          </h1>
        </header>

        <Separator className="my-5" />

        <div className="space-y-4">
          <BlockRenderer blocks={note.blocks} />
        </div>
      </article>
    </div>
  );

  return hasDiagrams ? (
    <DiagramModeProvider initialMode={getDiagramStyleMode(diagramBlocks[0])}>
      {content}
    </DiagramModeProvider>
  ) : (
    content
  );
}
