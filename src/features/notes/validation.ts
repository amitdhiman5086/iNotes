import { z } from "zod";
import {
  FOLDER_LIMITS,
  NOTE_DEFAULT_TOPIC,
  NOTE_LIMITS,
} from "@/config/constants";
import { isSlug, slugify } from "@/features/folders/validation";

const noteMetaInputSchema = z.object({
  title: z.string().trim().min(1).max(NOTE_LIMITS.titleMax),
  slug: z.string().trim().max(FOLDER_LIMITS.slugMax).optional(),
  topic: z
    .string()
    .trim()
    .min(1)
    .max(NOTE_LIMITS.topicMax)
    .default(NOTE_DEFAULT_TOPIC),
  tags: z
    .array(z.string().trim().min(1).max(NOTE_LIMITS.tagMax))
    .max(NOTE_LIMITS.tagsMax)
    .default([]),
  folderId: z.uuid().nullable().default(null),
  published: z.boolean(),
});

export interface NoteMetaInput {
  title: string;
  slug: string;
  topic: string;
  tags: string[];
  folderId: string | null;
  published: boolean;
}

export function parseNoteMeta(raw: unknown): NoteMetaInput | null {
  const parsed = noteMetaInputSchema.safeParse(raw);
  if (!parsed.success) return null;

  const { slug, ...rest } = parsed.data;
  const resolvedSlug = slug ? slug : slugify(rest.title);
  if (!isSlug(resolvedSlug)) return null;
  return { ...rest, slug: resolvedSlug };
}
