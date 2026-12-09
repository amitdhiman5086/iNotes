import type { SupabaseClient } from "@supabase/supabase-js";
import { buildFolderTree } from "@/features/folders/tree";
import type {
  FolderRecord,
  FolderStatus,
  FolderTreeNode,
} from "@/features/folders/types";

const FOLDERS_TABLE = "folders";
const FOLDER_COLUMNS =
  "id, owner_id, parent_id, slug, title, description, position, status, created_at, updated_at";
const PUBLISHED = "published" satisfies FolderStatus;

export interface FolderRow {
  id: string;
  owner_id: string;
  parent_id: string | null;
  slug: string;
  title: string;
  description: string | null;
  position: number;
  status: FolderStatus;
  created_at: string;
  updated_at: string;
}

export function mapFolderRow(row: FolderRow): FolderRecord {
  return {
    id: row.id,
    ownerId: row.owner_id,
    parentId: row.parent_id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    position: row.position,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function loadError(message: string, cause: unknown): Error {
  return new Error(`Failed to load folders: ${message}`, { cause });
}

export async function listPublishedFolders(
  client: SupabaseClient
): Promise<FolderRecord[]> {
  const { data, error } = await client
    .from(FOLDERS_TABLE)
    .select(FOLDER_COLUMNS)
    .eq("status", PUBLISHED)
    .order("position", { ascending: true })
    .order("title", { ascending: true })
    .overrideTypes<FolderRow[], { merge: false }>();

  if (error) throw loadError(error.message, error);
  return data.map(mapFolderRow);
}

export async function getPublishedFolderBySlug(
  client: SupabaseClient,
  slug: string
): Promise<FolderRecord | null> {
  const { data, error } = await client
    .from(FOLDERS_TABLE)
    .select(FOLDER_COLUMNS)
    .eq("slug", slug)
    .eq("status", PUBLISHED)
    .maybeSingle()
    .overrideTypes<FolderRow, { merge: false }>();

  if (error) throw loadError(error.message, error);
  return data ? mapFolderRow(data) : null;
}

export async function getPublishedFolderTree(
  client: SupabaseClient
): Promise<FolderTreeNode[]> {
  const folders = await listPublishedFolders(client);
  return buildFolderTree(folders).filter((node) => node.parentId === null);
}

export async function listPublishedChildFolders(
  client: SupabaseClient,
  parentId: string
): Promise<FolderRecord[]> {
  const { data, error } = await client
    .from(FOLDERS_TABLE)
    .select(FOLDER_COLUMNS)
    .eq("parent_id", parentId)
    .eq("status", PUBLISHED)
    .order("position", { ascending: true })
    .order("title", { ascending: true })
    .overrideTypes<FolderRow[], { merge: false }>();

  if (error) throw loadError(error.message, error);
  return data.map(mapFolderRow);
}

export async function listOwnerFolders(
  client: SupabaseClient,
  ownerId: string
): Promise<FolderRecord[]> {
  const { data, error } = await client
    .from(FOLDERS_TABLE)
    .select(FOLDER_COLUMNS)
    .eq("owner_id", ownerId)
    .order("position", { ascending: true })
    .order("title", { ascending: true })
    .overrideTypes<FolderRow[], { merge: false }>();

  if (error) throw loadError(error.message, error);
  return data.map(mapFolderRow);
}

export async function getOwnerFolderTree(
  client: SupabaseClient,
  ownerId: string
): Promise<FolderTreeNode[]> {
  return buildFolderTree(await listOwnerFolders(client, ownerId));
}
