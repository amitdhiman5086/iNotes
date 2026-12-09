import type { AiBlockCatalogEntry } from "@/blocks/types";

export const ANTI_SLOP_BANNED_WORDS = [
  "delve",
  "tapestry",
  "leverage",
  "unlock",
  "revolutionize",
] as const;

export const ANTI_SLOP_RULES: readonly string[] = [
  "Preserve the author's voice: keep their wording and mental models, and fix only clear typos.",
  `Never insert filler. Banned words: ${ANTI_SLOP_BANNED_WORDS.join(", ")}. No padded introductions and no generic conclusions.`,
  "Use only block types listed in the catalog below, and make every block's props match that type's propSchema.",
];

export function describeAiCatalog(
  catalog: readonly AiBlockCatalogEntry[]
): string {
  return JSON.stringify(
    catalog.map(({ type, propSchema, whenToUse, examples }) => ({
      type,
      propSchema,
      whenToUse,
      examples,
    })),
    null,
    2
  );
}

export function fenceUntrusted(text: string, closeTag: string): string {
  return text.replaceAll(closeTag, closeTag.replace("</", "<\\/"));
}
