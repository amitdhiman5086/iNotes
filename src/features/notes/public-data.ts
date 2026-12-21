import type { SupabaseClient } from "@supabase/supabase-js";
import {
  filterReachableNotes,
  getFolderTrail,
  indexReachableFolders,
} from "@/features/folders/browse";
import { listPublishedFolders } from "@/features/folders/queries";
import { buildFolderTree } from "@/features/folders/tree";
import type { FolderRecord, FolderTreeNode } from "@/features/folders/types";
import {
  getPublishedNoteBySlug,
  listPublishedNotesInFolder,
  listPublishedNoteThumbnails,
  listPublishedNotes,
} from "@/features/notes/queries";
import { getSeriesNeighbors, type SeriesNeighbors } from "@/features/notes/neighbors";
import type { NoteRecord, NoteSummary, NoteThumbnail } from "@/features/notes/types";

export async function settle<T, F>(
  fn: () => Promise<T>,
  fallback: F
): Promise<T | F> {
  try {
    return await fn();
  } catch {
    return fallback;
  }
}

export async function withThumbnails(
  client: SupabaseClient,
  notes: NoteSummary[]
): Promise<NoteSummary[]> {
  if (notes.length === 0) return notes;
  const thumbnails = await settle(
    () => listPublishedNoteThumbnails(
        client,
        notes.map((note) => note.id)
      ),
    new Map<string, NoteThumbnail>()
  );
  return notes.map((note) => {
    const thumbnail = thumbnails.get(note.id);
    return thumbnail ? { ...note, thumbnail } : note;
  });
}

export interface PublicLibrary {
  notes: NoteSummary[];
  folders: FolderRecord[];
  series: FolderTreeNode[];
}

export interface PublicNote {
  note: NoteRecord;
  trail: FolderRecord[];
  neighbors: SeriesNeighbors;
}

const NO_NEIGHBORS: SeriesNeighbors = { previous: null, next: null };

export async function loadPublicLibrary(
  client: SupabaseClient | null
): Promise<PublicLibrary> {
  if (!client) return { notes: [], folders: [], series: [] };

  const [notes, folderList] = await Promise.all([
    settle(() => listPublishedNotes(client), []),
    settle(() => listPublishedFolders(client), null),
  ]);
  const reachable = indexReachableFolders(folderList ?? []);
  const folders = [...reachable.values()];
  const series = buildFolderTree(folders).filter(
    (node) => node.parentId === null
  );

  return {
    notes: await withThumbnails(client, filterReachableNotes(notes, reachable)),
    folders,
    series,
  };
}

export async function loadPublicNote(
  client: SupabaseClient | null,
  slug: string
): Promise<PublicNote | null> {
  if (!client) return null;

  const note = await settle(() => getPublishedNoteBySlug(client, slug), null);
  if (!note) return null;
  const { folderId } = note;
  if (folderId === null) {
    return { note, trail: [], neighbors: NO_NEIGHBORS };
  }

  const folders = await settle(() => listPublishedFolders(client), null);
  if (!folders) return null;
  const trail = getFolderTrail(indexReachableFolders(folders), folderId);
  if (!trail) return null;

  const siblings = await settle(
    () => listPublishedNotesInFolder(client, folderId),
    []
  );
  return { note, trail, neighbors: getSeriesNeighbors(siblings, note.slug) };
}
