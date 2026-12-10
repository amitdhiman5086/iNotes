import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { CARD_TAG_LIMIT, getNotePath } from "@/config/constants";
import { getSeriesToneClass } from "@/config/theme";
import { NoteThumbnail } from "@/features/notes/components/note-thumbnail";
import { toIsoDate } from "@/features/notes/format";
import type { NoteSummary } from "@/features/notes/types";

export interface NoteSeriesTag {
  title: string;
  tone: number;
}

export function NoteListItem({
  note,
  now,
  series,
  headingLevel: Heading = "h2",
}: {
  note: NoteSummary;
  now: string;
  series?: NoteSeriesTag;
  headingLevel?: "h2" | "h3";
}) {
  const t = useTranslations("Library");
  const format = useFormatter();
  const date = note.publishedAt ?? note.updatedAt;
  const visibleTags = note.tags.slice(0, CARD_TAG_LIMIT);
  const hiddenTags = note.tags.length - visibleTags.length;

  return (
    <Link
      href={getNotePath(note.slug)}
      className="group flex items-start gap-4 rounded-xl border border-border bg-card p-4 shadow-xs transition-colors duration-(--dur-fast) hover:bg-secondary/55 active:bg-secondary"
    >
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {series ? (
            <>
              <span
                aria-hidden="true"
                className={`size-2.5 shrink-0 rounded-full ${getSeriesToneClass(series.tone)}`}
              />
              <span className="sr-only">
                {t("seriesDotAria", { title: series.title })}
              </span>
            </>
          ) : null}
          <span className="truncate font-semibold">{note.topic}</span>
        </div>
        <Heading className="font-hand text-2xl font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
          {note.title}
        </Heading>
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          {visibleTags.map((tag) => (
            <Badge key={tag} variant="outline">
              #{tag}
            </Badge>
          ))}
          {hiddenTags > 0 ? (
            <span>{t("tagOverflow", { count: hiddenTags })}</span>
          ) : null}
          <time dateTime={toIsoDate(date)} className="font-mono">
            {format.relativeTime(new Date(date), new Date(now))}
          </time>
        </div>
      </div>
      {note.thumbnail ? <NoteThumbnail thumbnail={note.thumbnail} /> : null}
    </Link>
  );
}
