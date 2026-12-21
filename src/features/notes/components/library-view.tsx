import { useTranslations } from "next-intl";
import { SeriesList } from "@/features/folders/components/series-list";
import { buildSeriesIndex } from "@/features/folders/series";
import type { FolderTreeNode } from "@/features/folders/types";
import { ContinueStrip } from "@/features/notes/components/continue-strip";
import { LibraryFilterList } from "@/features/notes/components/library-filter-list";
import type { NoteSeriesTag } from "@/features/notes/components/note-list-item";
import type { NoteSummary } from "@/features/notes/types";

export function LibraryView({
  notes,
  series,
  now,
}: {
  notes: NoteSummary[];
  series: FolderTreeNode[];
  now: string;
}) {
  const tCommon = useTranslations("Common");
  const tLibrary = useTranslations("Library");
  const { summaries, byFolderId } = buildSeriesIndex(series, notes);
  const seriesByNoteId: Record<string, NoteSeriesTag> = {};
  for (const note of notes) {
    const summary = note.folderId ? byFolderId.get(note.folderId) : undefined;
    if (summary) {
      seriesByNoteId[note.id] = { title: summary.title, tone: summary.tone };
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-5 sm:px-6 sm:py-10">
      <header className="mb-4 flex flex-wrap items-baseline gap-x-3">
        <h1 className="font-hand text-3xl font-bold leading-none text-foreground">
          {tCommon("appName")}
        </h1>
        <p className="text-sm text-muted-foreground">{tLibrary("tagline")}</p>
      </header>

      <ContinueStrip
        notes={notes.map(({ slug, title }) => ({ slug, title }))}
      />

      <SeriesList series={summaries} />

      <LibraryFilterList
        notes={notes}
        now={now}
        seriesByNoteId={seriesByNoteId}
      />
    </div>
  );
}
