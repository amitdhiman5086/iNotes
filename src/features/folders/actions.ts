"use server";

import {
  toActionError,
  type ActionResult,
} from "@/features/admin/action-result";
import { revalidatePublicContent } from "@/features/admin/revalidate";
import {
  isUuid,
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

export async function updateFolder(
  folderId: string,
  input: FolderInput
): Promise<ActionResult> {
  const session = await getOwnerSession();
  if (!session) return { ok: false, error: "unauthorized" };
  const parsed = parseFolderInput(input);
  if (!isUuid(folderId) || !parsed) return { ok: false, error: "invalid" };
  if (parsed.parentId === folderId) return { ok: false, error: "cycle" };

  const { supabase, user } = session;
  const { data, error } = await supabase
    .from("folders")
    .update({
      title: parsed.title,
      slug: parsed.slug,
      parent_id: parsed.parentId,
      position: parsed.position,
      status: toFolderStatus(parsed.published),
    })
    .eq("id", folderId)
    .eq("owner_id", user.id)
    .select("id");

  if (error) return { ok: false, error: toActionError(error) };
  if (data.length === 0) return { ok: false, error: "notFound" };

  revalidatePublicContent();
  return { ok: true, data: undefined };
}

export async function deleteFolder(folderId: string): Promise<ActionResult> {
  const session = await getOwnerSession();
  if (!session) return { ok: false, error: "unauthorized" };
  if (!isUuid(folderId)) return { ok: false, error: "invalid" };

  const { supabase, user } = session;
  const { data: children, error: childrenError } = await supabase
    .from("folders")
    .select("id")
    .eq("parent_id", folderId)
    .eq("owner_id", user.id)
    .limit(1);

  if (childrenError) return { ok: false, error: "failed" };
  if (children.length > 0) return { ok: false, error: "hasChildren" };

  const { data, error } = await supabase
    .from("folders")
    .delete()
    .eq("id", folderId)
    .eq("owner_id", user.id)
    .select("id");

  if (error) return { ok: false, error: toActionError(error) };
  if (data.length === 0) return { ok: false, error: "notFound" };

  revalidatePublicContent();
  return { ok: true, data: undefined };
}
