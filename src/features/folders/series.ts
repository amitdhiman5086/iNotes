import { getDescendantIds } from "@/features/folders/tree";
import type { FolderTreeNode } from "@/features/folders/types";
import type { NoteSummary } from "@/features/notes/types";

export interface SeriesSummary {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  tone: number;
  noteCount: number;
  noteSlugs: string[];
}

export interface SeriesIndex {
  summaries: SeriesSummary[];
  byFolderId: Map<string, SeriesSummary>;
}

export function buildSeriesIndex(
  series: readonly FolderTreeNode[],
  notes: readonly NoteSummary[]
): SeriesIndex {
  const byFolderId = new Map<string, SeriesSummary>();
  const summaries = series.map((node, tone) => {
    const summary: SeriesSummary = {
      id: node.id,
      slug: node.slug,
      title: node.title,
      description: node.description,
      tone,
      noteCount: 0,
      noteSlugs: [],
    };
    byFolderId.set(node.id, summary);
    for (const id of getDescendantIds(node)) byFolderId.set(id, summary);
    return summary;
  });

  for (const note of notes) {
    const summary = note.folderId ? byFolderId.get(note.folderId) : undefined;
    if (!summary) continue;
    summary.noteCount += 1;
    summary.noteSlugs.push(note.slug);
  }

  return { summaries, byFolderId };
}
