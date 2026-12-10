import type { SupabaseClient } from "@supabase/supabase-js";
import { parseStoredBlocks } from "@/blocks/schema";
import { getNoteThumbnail } from "@/features/notes/thumbnail";
import type {
  NoteRecord,
  NoteStatus,
  NoteSummary,
  NoteThumbnail,
} from "@/features/notes/types";

const NOTES_TABLE = "notes";
const NOTE_SUMMARY_COLUMNS =
  "id, owner_id, folder_id, slug, title, topic, tags, status, position, created_at, updated_at, published_at";
const NOTE_COLUMNS = `${NOTE_SUMMARY_COLUMNS}, blocks`;
const PUBLISHED = "published" satisfies NoteStatus;

export interface NoteSummaryRow {
  id: string;
  owner_id: string;
  folder_id: string | null;
  slug: string;
  title: string;
  topic: string;
  tags: string[];
  status: NoteStatus;
  position: number;
  created_at: string;
  updated_at: string;
  published_at: string | null;
}

export interface NoteRow extends NoteSummaryRow {
  blocks: unknown;
}

export function mapNoteSummaryRow(row: NoteSummaryRow): NoteSummary {
  return {
    id: row.id,
    ownerId: row.owner_id,
    folderId: row.folder_id,
    slug: row.slug,
    title: row.title,
    topic: row.topic,
    tags: row.tags,
    status: row.status,
    position: row.position,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publishedAt: row.published_at,
  };
}

export function mapNoteRow(row: NoteRow): NoteRecord {
  return {
    ...mapNoteSummaryRow(row),
    blocks: parseStoredBlocks(row.blocks),
  };
}

function loadError(message: string, cause: unknown): Error {
  return new Error(`Failed to load notes: ${message}`, { cause });
}

export async function listPublishedNotes(
  client: SupabaseClient
): Promise<NoteSummary[]> {
  const { data, error } = await client
    .from(NOTES_TABLE)
    .select(NOTE_SUMMARY_COLUMNS)
    .eq("status", PUBLISHED)
    .order("published_at", { ascending: false })
    .overrideTypes<NoteSummaryRow[], { merge: false }>();

  if (error) throw loadError(error.message, error);
  return data.map(mapNoteSummaryRow);
}

export async function listPublishedNoteThumbnails(
  client: SupabaseClient,
  ids: readonly string[]
): Promise<Map<string, NoteThumbnail>> {
  const { data, error } = await client
    .from(NOTES_TABLE)
    .select("id, blocks")
    .in("id", ids)
    .eq("status", PUBLISHED)
    .overrideTypes<Pick<NoteRow, "id" | "blocks">[], { merge: false }>();

  if (error) throw loadError(error.message, error);
  const thumbnails = new Map<string, NoteThumbnail>();
  for (const row of data) {
    const thumbnail = getNoteThumbnail(parseStoredBlocks(row.blocks));
    if (thumbnail) thumbnails.set(row.id, thumbnail);
  }
  return thumbnails;
}

export async function listPublishedNotesInFolder(
  client: SupabaseClient,
  folderId: string
): Promise<NoteSummary[]> {
  const { data, error } = await client
    .from(NOTES_TABLE)
    .select(NOTE_SUMMARY_COLUMNS)
    .eq("folder_id", folderId)
    .eq("status", PUBLISHED)
    .order("position", { ascending: true })
    .order("title", { ascending: true })
    .overrideTypes<NoteSummaryRow[], { merge: false }>();

  if (error) throw loadError(error.message, error);
  return data.map(mapNoteSummaryRow);
}

export async function getPublishedNoteBySlug(
  client: SupabaseClient,
  slug: string
): Promise<NoteRecord | null> {
  const { data, error } = await client
    .from(NOTES_TABLE)
    .select(NOTE_COLUMNS)
    .eq("slug", slug)
    .eq("status", PUBLISHED)
    .maybeSingle()
    .overrideTypes<NoteRow, { merge: false }>();

  if (error) throw loadError(error.message, error);
  return data ? mapNoteRow(data) : null;
}

export async function listOwnerNotes(
  client: SupabaseClient,
  ownerId: string
): Promise<NoteSummary[]> {
  const { data, error } = await client
    .from(NOTES_TABLE)
    .select(NOTE_SUMMARY_COLUMNS)
    .eq("owner_id", ownerId)
    .order("updated_at", { ascending: false })
    .overrideTypes<NoteSummaryRow[], { merge: false }>();

  if (error) throw loadError(error.message, error);
  return data.map(mapNoteSummaryRow);
}

export async function getOwnerNoteById(
  client: SupabaseClient,
  ownerId: string,
  noteId: string
): Promise<NoteRecord | null> {
  const { data, error } = await client
    .from(NOTES_TABLE)
    .select(NOTE_COLUMNS)
    .eq("id", noteId)
    .eq("owner_id", ownerId)
    .maybeSingle()
    .overrideTypes<NoteRow, { merge: false }>();

  if (error) throw loadError(error.message, error);
  return data ? mapNoteRow(data) : null;
}
