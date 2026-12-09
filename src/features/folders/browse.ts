import type { FolderRecord } from "@/features/folders/types";
import type { NoteSummary } from "@/features/notes/types";

function compareFolders(a: FolderRecord, b: FolderRecord): number {
  return a.position - b.position || a.title.localeCompare(b.title);
}

function walkToRoot(
  folder: FolderRecord,
  published: ReadonlyMap<string, FolderRecord>
): FolderRecord[] | null {
  const chain: FolderRecord[] = [];
  const seen = new Set<string>();
  let cursor: FolderRecord | undefined = folder;
  while (cursor) {
    if (seen.has(cursor.id)) return null;
    seen.add(cursor.id);
    chain.unshift(cursor);
    if (cursor.parentId === null) return chain;
    cursor = published.get(cursor.parentId);
  }
  return null;
}

export function indexReachableFolders(
  folders: readonly FolderRecord[]
): Map<string, FolderRecord> {
  const published = new Map(
    folders
      .filter((folder) => folder.status === "published")
      .map((folder) => [folder.id, folder])
  );
  const reachable = new Map<string, FolderRecord>();
  for (const folder of published.values()) {
    if (walkToRoot(folder, published)) reachable.set(folder.id, folder);
  }
  return reachable;
}

export function getFolderTrail(
  reachable: ReadonlyMap<string, FolderRecord>,
  folderId: string
): FolderRecord[] | null {
  const folder = reachable.get(folderId);
  return folder ? walkToRoot(folder, reachable) : null;
}

export interface ResolvedFolder {
  folder: FolderRecord;
  trail: FolderRecord[];
  children: FolderRecord[];
}

export function resolveFolderBySlug(
  folders: readonly FolderRecord[],
  slug: string
): ResolvedFolder | null {
  const reachable = indexReachableFolders(folders);
  const folder = [...reachable.values()].find((f) => f.slug === slug);
  if (!folder) return null;
  const trail = getFolderTrail(reachable, folder.id);
  if (!trail) return null;
  const children = [...reachable.values()]
    .filter((f) => f.parentId === folder.id)
    .sort(compareFolders);
  return { folder, trail, children };
}

export function filterReachableNotes<T extends Pick<NoteSummary, "folderId">>(
  notes: readonly T[],
  reachable: ReadonlyMap<string, FolderRecord>
): T[] {
  return notes.filter(
    (note) => note.folderId === null || reachable.has(note.folderId)
  );
}
