"use server";

import { blockRegistry, validateBlocksForWrite } from "@/blocks";
import type { ActionResult } from "@/features/admin/action-result";
import { revalidatePublicContent } from "@/features/admin/revalidate";
import { ownerFolderExists } from "@/features/folders/mutations";
import { isUuid } from "@/features/folders/validation";
import {
  deleteOwnerNote,
  getOwnerNoteStatus,
  insertOwnerNote,
  moveOwnerNote,
  setOwnerNoteStatus,
  updateOwnerNote,
} from "@/features/notes/mutations";
import { parseNoteMeta } from "@/features/notes/validation";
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

export async function createNote(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  const session = await getOwnerSession();
  if (!session) return { ok: false, error: "unauthorized" };
  const meta = parseNoteMeta(input);
  if (!meta) return { ok: false, error: "invalid" };

  const { supabase, user } = session;
  if (meta.folderId !== null) {
    const folder = await ownerFolderExists(supabase, user.id, meta.folderId);
    if (!folder.ok) return folder;
    if (!folder.data) return { ok: false, error: "invalid" };
  }

  const created = await insertOwnerNote(supabase, user.id, {
    title: meta.title,
    slug: meta.slug,
    topic: meta.topic,
    tags: meta.tags,
    folderId: meta.folderId,
    position: 0,
    blocks: [],
    published: meta.published,
  });
  if (!created.ok) return created;

  revalidatePublicContent();
  return created;
}

export interface SaveNoteInput {
  meta: unknown;
  blocks: unknown;
}

export async function saveNote(
  noteId: string,
  input: SaveNoteInput,
  previousUpdatedAt: string
): Promise<ActionResult<{ updatedAt: string }>> {
  const session = await getOwnerSession();
  if (!session) return { ok: false, error: "unauthorized" };

  const meta = parseNoteMeta(input?.meta);
  if (!isUuid(noteId) || !meta || typeof previousUpdatedAt !== "string") {
    return { ok: false, error: "invalid" };
  }
  const validated = validateBlocksForWrite(
    blockRegistry,
    input.blocks,
    new Set(),
    "owner"
  );
  if (!validated.ok) return { ok: false, error: "invalid" };

  const { supabase, user } = session;
  if (meta.folderId !== null) {
    const folder = await ownerFolderExists(supabase, user.id, meta.folderId);
    if (!folder.ok) return folder;
    if (!folder.data) return { ok: false, error: "invalid" };
  }

  const current = await getOwnerNoteStatus(supabase, user.id, noteId);
  if (!current.ok) return current;

  const becomesPublished = meta.published && current.data.status !== "published";
  const saved = await updateOwnerNote(
    supabase,
    user.id,
    noteId,
    {
      title: meta.title,
      slug: meta.slug,
      topic: meta.topic,
      tags: meta.tags,
      folder_id: meta.folderId,
      blocks: validated.blocks,
      status: meta.published ? "published" : "draft",
      ...(becomesPublished ? { published_at: new Date().toISOString() } : {}),
    },
    previousUpdatedAt
  );
  if (saved.ok) revalidatePublicContent();
  return saved;
}

export async function deleteNote(noteId: string): Promise<ActionResult> {
  const session = await getOwnerSession();
  if (!session) return { ok: false, error: "unauthorized" };
  if (!isUuid(noteId)) return { ok: false, error: "invalid" };

  const { supabase, user } = session;
  const result = await deleteOwnerNote(supabase, user.id, noteId);
  if (result.ok) revalidatePublicContent();
  return result;
}

export async function moveNoteToFolder(
  noteId: string,
  folderId: string | null
): Promise<ActionResult> {
  const session = await getOwnerSession();
  if (!session) return { ok: false, error: "unauthorized" };
  if (!isUuid(noteId) || (folderId !== null && !isUuid(folderId))) {
    return { ok: false, error: "invalid" };
  }

  const { supabase, user } = session;
  if (folderId !== null) {
    const folder = await ownerFolderExists(supabase, user.id, folderId);
    if (!folder.ok) return folder;
    if (!folder.data) return { ok: false, error: "invalid" };
  }

  const result = await moveOwnerNote(supabase, user.id, noteId, folderId);
  if (result.ok) revalidatePublicContent();
  return result;
}
