import { FOLDER_LIMITS } from "@/config/constants";
import type { FolderStatus } from "@/features/folders/types";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isSlug(value: string): boolean {
  return value.length <= FOLDER_LIMITS.slugMax && SLUG_PATTERN.test(value);
}

export interface FolderInput {
  title: string;
  slug: string;
  parentId: string | null;
  position: number;
  published: boolean;
}

export function slugify(title: string): string {
  return title
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, FOLDER_LIMITS.slugMax)
    .replace(/-+$/g, "");
}

export function toFolderStatus(published: boolean): FolderStatus {
  return published ? "published" : "draft";
}

function readField(source: object, key: string): unknown {
  return Reflect.get(source, key);
}

export function parseFolderInput(raw: unknown): FolderInput | null {
  if (typeof raw !== "object" || raw === null) return null;

  const rawTitle = readField(raw, "title");
  if (typeof rawTitle !== "string") return null;
  const title = rawTitle.trim();
  if (title.length < 1 || title.length > FOLDER_LIMITS.titleMax) return null;

  const slugInput = readField(raw, "slug");
  const rawSlug =
    typeof slugInput === "string" && slugInput.trim() !== ""
      ? slugInput.trim()
      : slugify(title);
  if (!isSlug(rawSlug)) return null;

  const parentId = readField(raw, "parentId") ?? null;
  if (parentId !== null && !isUuid(parentId)) return null;

  const position = readField(raw, "position");
  if (
    typeof position !== "number" ||
    !Number.isInteger(position) ||
    position < 0 ||
    position > FOLDER_LIMITS.positionMax
  ) {
    return null;
  }

  const published = readField(raw, "published");
  if (typeof published !== "boolean") return null;

  return {
    title,
    slug: rawSlug,
    parentId,
    position,
    published,
  };
}
