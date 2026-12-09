"use server";

import {
  toActionError,
  type ActionResult,
} from "@/features/admin/action-result";
import { revalidatePublicContent } from "@/features/admin/revalidate";
import {
  parseFolderInput,
  toFolderStatus,
  type FolderInput,
} from "@/features/folders/validation";
import { getOwnerSession } from "@/lib/supabase/server";

export async function createFolder(
  input: FolderInput
): Promise<ActionResult<{ id: string }>> {
  const session = await getOwnerSession();
  if (!session) return { ok: false, error: "unauthorized" };
  const parsed = parseFolderInput(input);
  if (!parsed) return { ok: false, error: "invalid" };

  const { supabase, user } = session;
  const { data, error } = await supabase
    .from("folders")
    .insert({
      owner_id: user.id,
      title: parsed.title,
      slug: parsed.slug,
      parent_id: parsed.parentId,
      position: parsed.position,
      status: toFolderStatus(parsed.published),
    })
    .select("id");

  if (error) return { ok: false, error: toActionError(error) };
  const [created] = data;
  if (!created) return { ok: false, error: "failed" };

  revalidatePublicContent();
  return { ok: true, data: { id: String(created.id) } };
}
