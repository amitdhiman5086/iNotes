"use server";

import {
  toActionError,
  type ActionResult,
} from "@/features/admin/action-result";
import { revalidatePublicContent } from "@/features/admin/revalidate";
import { isUuid } from "@/features/folders/validation";
import { getOwnerSession } from "@/lib/supabase/server";

export async function setNotePublished(
  noteId: string,
  published: boolean
): Promise<ActionResult> {
  const session = await getOwnerSession();
  if (!session) return { ok: false, error: "unauthorized" };
  if (!isUuid(noteId) || typeof published !== "boolean") {
    return { ok: false, error: "invalid" };
  }

  const { supabase, user } = session;
  const patch = published
    ? { status: "published", published_at: new Date().toISOString() }
    : { status: "draft" };

  const { data, error } = await supabase
    .from("notes")
    .update(patch)
    .eq("id", noteId)
    .eq("owner_id", user.id)
    .select("id");

  if (error) return { ok: false, error: toActionError(error) };
  if (data.length === 0) return { ok: false, error: "notFound" };

  revalidatePublicContent();
  return { ok: true, data: undefined };
}
