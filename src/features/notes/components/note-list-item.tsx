import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { cn } from "cn";
import { SkeletonText } from "@/components/loading-region";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CARD_TAG_LIMIT, getNotePath } from "@/config/constants";
import { getSeriesToneClass } from "@/config/theme";
import { NoteThumbnail } from "@/features/notes/components/note-thumbnail";
import { toIsoDate } from "@/features/notes/format";
import type { NoteSummary } from "@/features/notes/types";

export interface NoteSeriesTag {
  title: string;
  tone: number;
}

const NOTE_CARD_CLASS =
  "flex items-start gap-4 rounded-xl border border-border bg-card p-4 shadow-xs";

export type NoteListItemProps =
  | { loading: true; showThumbnail?: boolean }
  | {
      loading?: false;
      note: NoteSummary;
      now: string;
      series?: NoteSeriesTag;
      headingLevel?: "h2" | "h3";
    };

function NoteListItemSkeleton({
  showThumbnail = false,
}: {
  showThumbnail?: boolean;
}) {
  return (
    <div className={NOTE_CARD_CLASS}>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex items-center gap-2 text-xs">
          <Skeleton className="size-2.5 shrink-0 rounded-full" />
          <SkeletonText className="w-20 text-xs" />
        </div>
        <SkeletonText className="w-3/4 font-hand text-2xl font-bold leading-snug" />
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <Skeleton className="h-5 w-14 rounded-4xl" />
          <Skeleton className="h-5 w-16 rounded-4xl" />
          <SkeletonText className="w-14 font-mono text-xs" />
        </div>
      </div>
      {showThumbnail ? (
        <Skeleton className="h-14 w-24 shrink-0 rounded-md border border-border" />
      ) : null}
    </div>
  );
}

function NoteListItemLoaded({
  note,
  now,
  series,
  headingLevel: Heading = "h2",
}: Extract<NoteListItemProps, { loading?: false }>) {
  const t = useTranslations("Library");
  const format = useFormatter();
  const date = note.publishedAt ?? note.updatedAt;
  const visibleTags = note.tags.slice(0, CARD_TAG_LIMIT);
  const hiddenTags = note.tags.length - visibleTags.length;

  return (
    <Link
      href={getNotePath(note.slug)}
      className={cn(
        NOTE_CARD_CLASS,
        "group transition-colors duration-(--dur-fast) hover:bg-secondary/55 active:bg-secondary",
      )}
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

export function NoteListItem(props: NoteListItemProps) {
  if (props.loading) {
    return <NoteListItemSkeleton showThumbnail={props.showThumbnail} />;
  }
  return <NoteListItemLoaded {...props} />;
}
