import { useTranslations } from "next-intl";
import { cn } from "cn";
import { collectDiagramBlocks } from "@/blocks";
import { getDiagramStyleMode } from "@/blocks/definitions/arrow-flow";
import { BlockRenderer } from "@/blocks/renderer";
import { RecallProvider } from "@/features/notes/components/recall";
import { DiagramModeProvider } from "@/features/notes/components/note-reader-controls";
import { SeriesNav } from "@/features/notes/components/series-nav";
import type { SeriesNeighbors } from "@/features/notes/neighbors";
import { ReaderToc } from "@/features/notes/components/reader-toc";
import { ReaderBar } from "@/features/notes/components/reader-bar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { CARD_TAG_LIMIT } from "@/config/constants";
import type { FolderRecord } from "@/features/folders/types";
import { toIsoDate } from "@/features/notes/format";
import { collectHeadings } from "@/features/notes/toc";
import type { ReaderNote } from "@/features/notes/types";

export function NoteReader({
  note,
  trail = [],
  neighbors = { previous: null, next: null },
}: {
  note: ReaderNote;
  trail?: readonly FolderRecord[];
  neighbors?: SeriesNeighbors;
}) {
  const tLibrary = useTranslations("Library");
  const diagramBlocks = collectDiagramBlocks(note.blocks);
  const hasDiagrams = diagramBlocks.length > 0;
  const visibleTags = note.tags.slice(0, CARD_TAG_LIMIT);
  const headings = collectHeadings(note.blocks);
  const hasToc = headings.length > 0;
  const hiddenTags = note.tags.length - visibleTags.length;

  const content = (
    <RecallProvider>
      <ReaderBar slug={note.slug} trail={trail} wide={hasToc} />
      <div
        className={cn(
          "mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10",
          hasToc &&
            "lg:grid lg:max-w-5xl lg:grid-cols-[minmax(0,1fr)_12rem] lg:gap-8",
        )}
      >
        <div className="min-w-0">
          <article className="rounded-xl border border-border bg-card px-5 py-7 shadow-xs sm:px-10 sm:py-9">
            <header className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="secondary">{note.topic}</Badge>
                  {visibleTags.map((tag) => (
                    <Badge key={tag} variant="outline">
                      #{tag}
                    </Badge>
                  ))}
                  {hiddenTags > 0 ? (
                    <span>
                      {tLibrary("tagOverflow", { count: hiddenTags })}
                    </span>
                  ) : null}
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
          <SeriesNav neighbors={neighbors} />
        </div>
        {hasToc ? (
          <aside className="hidden lg:block">
            <ReaderToc entries={headings} />
          </aside>
        ) : null}
      </div>
    </RecallProvider>
  );

  return hasDiagrams ? (
    <DiagramModeProvider initialMode={getDiagramStyleMode(diagramBlocks[0])}>
      {content}
    </DiagramModeProvider>
  ) : (
    content
  );
}
