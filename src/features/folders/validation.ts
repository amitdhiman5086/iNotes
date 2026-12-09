import { FOLDER_LIMITS } from "@/config/constants";
import type { FolderStatus } from "@/features/folders/types";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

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

export function parseFolderInput(raw: unknown): FolderInput | null {
  if (typeof raw !== "object" || raw === null) return null;
  const input = raw as Record<string, unknown>;

  if (typeof input.title !== "string") return null;
  const title = input.title.trim();
  if (title.length < 1 || title.length > FOLDER_LIMITS.titleMax) return null;

  const rawSlug =
    typeof input.slug === "string" && input.slug.trim() !== ""
      ? input.slug.trim()
      : slugify(title);
  if (rawSlug.length > FOLDER_LIMITS.slugMax || !SLUG_PATTERN.test(rawSlug)) {
    return null;
  }

  const parentId = input.parentId ?? null;
  if (parentId !== null && !isUuid(parentId)) return null;

  const position = input.position;
  if (
    typeof position !== "number" ||
    !Number.isInteger(position) ||
    position < 0 ||
    position > FOLDER_LIMITS.positionMax
  ) {
    return null;
  }

  if (typeof input.published !== "boolean") return null;

  return {
    title,
    slug: rawSlug,
    parentId,
    position,
    published: input.published,
  };
}
