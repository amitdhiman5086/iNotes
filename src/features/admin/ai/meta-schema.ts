import { z } from "zod";
import { AI_FORMAT_LIMITS, NOTE_LIMITS } from "@/config/constants";

const aiMetaSchema = z.object({
  topic: z.string().trim().min(1).max(NOTE_LIMITS.topicMax).optional(),
  tags: z
    .array(z.string().trim().min(1).max(NOTE_LIMITS.tagMax))
    .max(NOTE_LIMITS.tagsMax)
    .optional(),
});

export interface AiMetaSuggestion {
  topic?: string;
  tags?: string[];
}

/**
 * Lenient: AI metadata is a suggestion, so anything malformed is dropped
 * instead of failing the whole response.
 */
export function parseAiMeta(raw: unknown): AiMetaSuggestion | undefined {
  const parsed = aiMetaSchema.safeParse(raw);
  if (!parsed.success) return undefined;
  const meta: AiMetaSuggestion = {};
  if (parsed.data.topic) meta.topic = parsed.data.topic;
  if (parsed.data.tags?.length) {
    meta.tags = [...new Set(parsed.data.tags)].slice(
      0,
      AI_FORMAT_LIMITS.suggestedTagsMax
    );
  }
  return meta.topic || meta.tags ? meta : undefined;
}
