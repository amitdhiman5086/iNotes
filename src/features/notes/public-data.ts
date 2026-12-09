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
  listPublishedNotes,
} from "@/features/notes/queries";
import type { NoteRecord, NoteSummary } from "@/features/notes/types";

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

export interface PublicLibrary {
  notes: NoteSummary[];
  folders: FolderRecord[];
  series: FolderTreeNode[];
}

export interface PublicNote {
  note: NoteRecord;
  trail: FolderRecord[];
}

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
    notes: filterReachableNotes(notes, reachable),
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
  if (note.folderId === null) return { note, trail: [] };

  const folders = await settle(() => listPublishedFolders(client), null);
  if (!folders) return null;
  const trail = getFolderTrail(indexReachableFolders(folders), note.folderId);
  return trail ? { note, trail } : null;
}
