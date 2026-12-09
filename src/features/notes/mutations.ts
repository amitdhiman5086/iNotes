import type { SupabaseClient } from "@supabase/supabase-js";
import type { BlockInstance } from "@/blocks";
import {
  toActionError,
  type ActionResult,
} from "@/features/admin/action-result";

export async function setOwnerNoteStatus(
  client: SupabaseClient,
  ownerId: string,
  noteId: string,
  published: boolean
): Promise<ActionResult> {
  const patch = published
    ? { status: "published", published_at: new Date().toISOString() }
    : { status: "draft" };

  const { data, error } = await client
    .from("notes")
    .update(patch)
    .eq("id", noteId)
    .eq("owner_id", ownerId)
    .select("id");

  if (error) return { ok: false, error: toActionError(error) };
  if (data.length === 0) return { ok: false, error: "notFound" };
  return { ok: true, data: undefined };
}

export interface NewOwnerNote {
  title: string;
  slug: string;
  topic: string;
  tags: string[];
  folderId: string | null;
  position: number;
  blocks: BlockInstance[];
}

export async function insertOwnerNote(
  client: SupabaseClient,
  ownerId: string,
  note: NewOwnerNote
): Promise<ActionResult<{ id: string }>> {
  const { data, error } = await client
    .from("notes")
    .insert({
      owner_id: ownerId,
      title: note.title,
      slug: note.slug,
      topic: note.topic,
      tags: note.tags,
      folder_id: note.folderId,
      position: note.position,
      blocks: note.blocks,
      status: "draft",
    })
    .select("id");

  if (error) return { ok: false, error: toActionError(error) };
  const [created] = data;
  if (!created) return { ok: false, error: "failed" };
  return { ok: true, data: { id: String(created.id) } };
}
