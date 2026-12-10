import { FOLDER_PARENT_NONE_VALUE } from "@/config/constants";
import type { FolderRecord } from "@/features/folders/types";
import { slugify } from "@/features/folders/validation";
import { flattenFolderTree, buildFolderTree } from "@/features/folders/tree";
import type { NoteRecord } from "@/features/notes/types";
import type { NoteMetaInput } from "@/features/notes/validation";

export interface NoteMetaDraft {
  title: string;
  slug: string;
  slugTouched: boolean;
  topic: string;
  tags: string;
  folderId: string;
  published: boolean;
}

export interface FolderOption {
  id: string;
  title: string;
  depth: number;
}

export function nextSlug(
  title: string,
  slug: string,
  touched: boolean
): string {
  return touched ? slug : slugify(title);
}

export function parseTags(text: string): string[] {
  return text
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag) => tag !== "");
}

export function joinTags(tags: readonly string[]): string {
  return tags.join(", ");
}

export function toMetaInput(draft: NoteMetaDraft): NoteMetaInput {
  return {
    title: draft.title,
    slug: draft.slug,
    topic: draft.topic,
    tags: parseTags(draft.tags),
    folderId:
      draft.folderId === FOLDER_PARENT_NONE_VALUE ? null : draft.folderId,
    published: draft.published,
  };
}

export function metaFromNote(
  note: Pick<
    NoteRecord,
    "title" | "slug" | "topic" | "tags" | "folderId" | "status"
  >
): NoteMetaDraft {
  return {
    title: note.title,
    slug: note.slug,
    slugTouched: true,
    topic: note.topic,
    tags: joinTags(note.tags),
    folderId: note.folderId ?? FOLDER_PARENT_NONE_VALUE,
    published: note.status === "published",
  };
}

export function toFolderOptions(folders: readonly FolderRecord[]): FolderOption[] {
  return flattenFolderTree(buildFolderTree(folders)).map(
    ({ folder, depth }) => ({ id: folder.id, title: folder.title, depth })
  );
}

/**
 * Adds a just-created folder to the flattened picker list, right after its
 * parent's subtree (or at the end for a root folder).
 */
export function insertFolderOption(
  options: readonly FolderOption[],
  folder: { id: string; title: string; parentId: string | null }
): FolderOption[] {
  const parentIndex = folder.parentId
    ? options.findIndex((option) => option.id === folder.parentId)
    : -1;
  if (parentIndex === -1) {
    return [...options, { id: folder.id, title: folder.title, depth: 0 }];
  }
  const depth = options[parentIndex].depth + 1;
  let at = parentIndex + 1;
  while (at < options.length && options[at].depth >= depth) at += 1;
  return [
    ...options.slice(0, at),
    { id: folder.id, title: folder.title, depth },
    ...options.slice(at),
  ];
}
