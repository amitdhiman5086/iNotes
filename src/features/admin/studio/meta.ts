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
    tags: note.tags.join(", "),
    folderId: note.folderId ?? FOLDER_PARENT_NONE_VALUE,
    published: note.status === "published",
  };
}

export function toFolderOptions(folders: readonly FolderRecord[]): FolderOption[] {
  return flattenFolderTree(buildFolderTree(folders)).map(
    ({ folder, depth }) => ({ id: folder.id, title: folder.title, depth })
  );
}
