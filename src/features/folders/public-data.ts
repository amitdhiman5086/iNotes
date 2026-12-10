import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveFolderBySlug, type ResolvedFolder } from "@/features/folders/browse";
import { listPublishedFolders } from "@/features/folders/queries";
import { listPublishedNotesInFolder } from "@/features/notes/queries";
import { settle, withThumbnails } from "@/features/notes/public-data";
import type { NoteSummary } from "@/features/notes/types";

export interface PublicFolder extends ResolvedFolder {
  notes: NoteSummary[];
}

export async function loadPublicFolder(
  client: SupabaseClient | null,
  slug: string
): Promise<PublicFolder | null> {
  if (!client) return null;

  const folders = await settle(() => listPublishedFolders(client), null);
  if (!folders) return null;
  const resolved = resolveFolderBySlug(folders, slug);
  if (!resolved) return null;

  const notes = await settle(
    () => listPublishedNotesInFolder(client, resolved.folder.id),
    []
  );
  return { ...resolved, notes: await withThumbnails(client, notes) };
}
