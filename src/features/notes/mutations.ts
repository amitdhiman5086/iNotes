import type { SupabaseClient } from "@supabase/supabase-js";
import { blocksSchema, type BlockInstance } from "@/blocks";
import type { NoteStatus } from "@/features/notes/types";
import {
  toActionError,
  type ActionResult,
  type AdminActionError,
} from "@/features/admin/action-result";

export type NoteWriteResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: AdminActionError };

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

export async function moveOwnerNote(
  client: SupabaseClient,
  ownerId: string,
  noteId: string,
  folderId: string | null
): Promise<ActionResult> {
  const { data, error } = await client
    .from("notes")
    .update({ folder_id: folderId })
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
  published?: boolean;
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
      ...(note.published
        ? { status: "published", published_at: new Date().toISOString() }
        : { status: "draft" }),
    })
    .select("id");

  if (error) return { ok: false, error: toActionError(error) };
  const [created] = data;
  if (!created) return { ok: false, error: "failed" };
  return { ok: true, data: { id: String(created.id) } };
}

export interface StoredNoteBlocks {
  blocks: BlockInstance[];
  updatedAt: string;
}

interface StoredNoteRow {
  id: string;
  blocks: unknown;
  updated_at: string;
}

export async function getOwnerNoteBlocks(
  client: SupabaseClient,
  ownerId: string,
  noteId: string
): Promise<ActionResult<StoredNoteBlocks>> {
  const { data, error } = await client
    .from("notes")
    .select("id, blocks, updated_at")
    .eq("id", noteId)
    .eq("owner_id", ownerId)
    .limit(1)
    .overrideTypes<StoredNoteRow[], { merge: false }>();

  if (error) return { ok: false, error: "failed" };
  const [row] = data;
  if (!row) return { ok: false, error: "notFound" };

  const parsed = blocksSchema.safeParse(row.blocks);
  if (!parsed.success) return { ok: false, error: "invalid" };
  return { ok: true, data: { blocks: parsed.data, updatedAt: row.updated_at } };
}

export async function saveOwnerNoteBlocks(
  client: SupabaseClient,
  ownerId: string,
  noteId: string,
  blocks: BlockInstance[],
  previousUpdatedAt: string
): Promise<NoteWriteResult> {
  const { data, error } = await client
    .from("notes")
    .update({ blocks })
    .eq("id", noteId)
    .eq("owner_id", ownerId)
    .eq("updated_at", previousUpdatedAt)
    .select("id");

  if (error) return { ok: false, error: toActionError(error) };
  if (data.length === 0) return { ok: false, error: "conflict" };
  return { ok: true, data: undefined };
}

export interface OwnerNotePatch {
  title: string;
  slug: string;
  topic: string;
  tags: string[];
  folder_id: string | null;
  blocks: BlockInstance[];
  status: NoteStatus;
  published_at?: string;
}

export async function updateOwnerNote(
  client: SupabaseClient,
  ownerId: string,
  noteId: string,
  patch: OwnerNotePatch,
  previousUpdatedAt: string
): Promise<NoteWriteResult<{ updatedAt: string }>> {
  const { data, error } = await client
    .from("notes")
    .update(patch)
    .eq("id", noteId)
    .eq("owner_id", ownerId)
    .eq("updated_at", previousUpdatedAt)
    .select("id, updated_at")
    .overrideTypes<{ id: string; updated_at: string }[], { merge: false }>();

  if (error) return { ok: false, error: toActionError(error) };
  const [row] = data;
  if (!row) return { ok: false, error: "conflict" };
  return { ok: true, data: { updatedAt: row.updated_at } };
}

export async function deleteOwnerNote(
  client: SupabaseClient,
  ownerId: string,
  noteId: string
): Promise<ActionResult> {
  const { data, error } = await client
    .from("notes")
    .delete()
    .eq("id", noteId)
    .eq("owner_id", ownerId)
    .select("id");

  if (error) return { ok: false, error: toActionError(error) };
  if (data.length === 0) return { ok: false, error: "notFound" };
  return { ok: true, data: undefined };
}

export async function getOwnerNoteStatus(
  client: SupabaseClient,
  ownerId: string,
  noteId: string
): Promise<ActionResult<{ status: NoteStatus }>> {
  const { data, error } = await client
    .from("notes")
    .select("id, status")
    .eq("id", noteId)
    .eq("owner_id", ownerId)
    .limit(1)
    .overrideTypes<{ id: string; status: NoteStatus }[], { merge: false }>();

  if (error) return { ok: false, error: "failed" };
  const [row] = data;
  if (!row) return { ok: false, error: "notFound" };
  return { ok: true, data: { status: row.status } };
}
