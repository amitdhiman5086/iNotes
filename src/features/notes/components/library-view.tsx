import { useTranslations } from "next-intl";
import { BookOpen } from "lucide-react";
import { LibraryFilterList } from "@/features/notes/components/library-filter-list";
import { SeriesList } from "@/features/folders/components/series-list";
import type { FolderTreeNode } from "@/features/folders/types";
import type { NoteSummary } from "@/features/notes/types";

export function LibraryView({
  notes,
  series,
}: {
  notes: NoteSummary[];
  series: FolderTreeNode[];
}) {
  const tCommon = useTranslations("Common");
  const tLibrary = useTranslations("Library");

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card px-5 py-4 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-secondary text-primary">
            <BookOpen className="size-4" strokeWidth={1.75} />
          </span>
          <div>
            <h1 className="font-hand text-3xl font-bold leading-none text-foreground">
              {tCommon("appName")}
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              {tLibrary("tagline")}
            </p>
          </div>
        </div>
      </header>

      <SeriesList series={series} />

      <LibraryFilterList notes={notes} />
    </div>
  );
}
