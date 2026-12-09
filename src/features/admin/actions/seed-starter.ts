"use server";

import {
  toActionError,
  type ActionResult,
} from "@/features/admin/action-result";
import { revalidatePublicContent } from "@/features/admin/revalidate";
import { buildStarterSeed } from "@/features/admin/starter-seed";
import { getOwnerSession } from "@/lib/supabase/server";

const IGNORE_DUPLICATES = { onConflict: "slug", ignoreDuplicates: true };

export async function seedStarterContent(): Promise<
  ActionResult<{ folders: number; notes: number }>
> {
  const session = await getOwnerSession();
  if (!session) return { ok: false, error: "unauthorized" };

  const { supabase, user } = session;
  const seed = buildStarterSeed(user.id, new Date().toISOString());

  const { data: insertedFolders, error: foldersError } = await supabase
    .from("folders")
    .upsert(seed.folders, IGNORE_DUPLICATES)
    .select("id");
  if (foldersError) return { ok: false, error: toActionError(foldersError) };

  const { data: folderRows, error: lookupError } = await supabase
    .from("folders")
    .select("id, slug")
    .eq("owner_id", user.id)
    .in(
      "slug",
      seed.folders.map((folder) => folder.slug)
    );
  if (lookupError) return { ok: false, error: toActionError(lookupError) };

  const folderIdBySlug = new Map(
    folderRows.map((row) => [String(row.slug), String(row.id)])
  );
  const noteRows = seed.notes.map(({ folderSlug, ...note }) => ({
    ...note,
    folder_id: folderIdBySlug.get(folderSlug) ?? null,
  }));

  const { data: insertedNotes, error: notesError } = await supabase
    .from("notes")
    .upsert(noteRows, IGNORE_DUPLICATES)
    .select("id");
  if (notesError) return { ok: false, error: toActionError(notesError) };

  revalidatePublicContent();
  return {
    ok: true,
    data: { folders: insertedFolders.length, notes: insertedNotes.length },
  };
}
