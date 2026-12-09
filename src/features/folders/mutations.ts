import type { SupabaseClient } from "@supabase/supabase-js";
import {
  toActionError,
  type ActionResult,
} from "@/features/admin/action-result";
import {
  toFolderStatus,
  type FolderInput,
} from "@/features/folders/validation";

export async function insertOwnerFolder(
  client: SupabaseClient,
  ownerId: string,
  folder: FolderInput
): Promise<ActionResult<{ id: string }>> {
  const { data, error } = await client
    .from("folders")
    .insert({
      owner_id: ownerId,
      title: folder.title,
      slug: folder.slug,
      parent_id: folder.parentId,
      position: folder.position,
      status: toFolderStatus(folder.published),
    })
    .select("id");

  if (error) return { ok: false, error: toActionError(error) };
  const [created] = data;
  if (!created) return { ok: false, error: "failed" };
  return { ok: true, data: { id: String(created.id) } };
}

export async function ownerFolderExists(
  client: SupabaseClient,
  ownerId: string,
  folderId: string
): Promise<ActionResult<boolean>> {
  const { data, error } = await client
    .from("folders")
    .select("id")
    .eq("id", folderId)
    .eq("owner_id", ownerId)
    .limit(1);

  if (error) return { ok: false, error: "failed" };
  return { ok: true, data: data.length > 0 };
}
