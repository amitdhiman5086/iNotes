import type { NoteSummary } from "@/features/notes/types";

export interface SeriesNeighbors {
  previous: NoteSummary | null;
  next: NoteSummary | null;
}

export function getSeriesNeighbors(
  siblings: readonly NoteSummary[],
  slug: string
): SeriesNeighbors {
  const ordered = [...siblings].sort(
    (a, b) => a.position - b.position || a.title.localeCompare(b.title)
  );
  const index = ordered.findIndex((note) => note.slug === slug);
  if (index === -1) return { previous: null, next: null };
  return {
    previous: ordered[index - 1] ?? null,
    next: ordered[index + 1] ?? null,
  };
}
