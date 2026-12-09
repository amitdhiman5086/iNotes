"use server";

import type { ActionResult } from "@/features/admin/action-result";
import { revalidatePublicContent } from "@/features/admin/revalidate";
import { setOwnerNoteStatus } from "@/features/notes/mutations";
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
  const result = await setOwnerNoteStatus(supabase, user.id, noteId, published);
  if (result.ok) revalidatePublicContent();
  return result;
}
