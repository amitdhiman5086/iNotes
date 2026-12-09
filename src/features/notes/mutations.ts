import type { SupabaseClient } from "@supabase/supabase-js";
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
