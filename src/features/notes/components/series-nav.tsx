import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { cn } from "cn";
import { getNotePath } from "@/config/constants";
import type { SeriesNeighbors } from "@/features/notes/neighbors";
import type { NoteSummary } from "@/features/notes/types";

function NeighborCard({
  note,
  direction,
}: {
  note: NoteSummary;
  direction: "previous" | "next";
}) {
  const t = useTranslations("NoteReader");
  const isNext = direction === "next";
  const Icon = isNext ? ArrowRight : ArrowLeft;

  return (
    <Link
      href={getNotePath(note.slug)}
      rel={isNext ? "next" : "prev"}
      className={cn(
        "group flex flex-col gap-1 rounded-xl border border-border bg-card p-4 shadow-xs transition-colors duration-(--dur-fast) hover:bg-secondary/55 active:bg-secondary",
        isNext && "items-end text-right sm:col-start-2"
      )}
    >
      <span className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        {isNext ? null : <Icon className="size-3.5" strokeWidth={1.75} />}
        {t(isNext ? "nextNote" : "previousNote")}
        {isNext ? <Icon className="size-3.5" strokeWidth={1.75} /> : null}
      </span>
      <span className="font-hand text-2xl font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
        {note.title}
      </span>
    </Link>
  );
}

export function SeriesNav({ neighbors }: { neighbors: SeriesNeighbors }) {
  const t = useTranslations("NoteReader");
  const { previous, next } = neighbors;
  if (!previous && !next) return null;

  return (
    <nav
      aria-label={t("seriesNavAria")}
      className="mt-6 grid gap-3 sm:grid-cols-2"
    >
      {previous ? <NeighborCard note={previous} direction="previous" /> : null}
      {next ? <NeighborCard note={next} direction="next" /> : null}
    </nav>
  );
}
