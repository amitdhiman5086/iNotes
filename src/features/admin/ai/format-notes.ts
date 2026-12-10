import {
  AI_FORMAT_LIMITS,
  NOTE_LIMITS,
  type AiFormatErrorCode,
} from "@/config/constants";
import type {
  AiBlockCatalogEntry,
  BlockInstance,
  BlockRegistry,
} from "@/blocks";
import type { AiMetaSuggestion } from "@/features/admin/ai/meta-schema";
import {
  requestChatCompletion,
  type OpenRouterConfig,
} from "@/features/admin/ai/openrouter";
import { parseModelBlocks, withUniqueIds } from "@/features/admin/ai/parse";
import { buildAiFormatMessages } from "@/features/admin/ai/prompt";
import { splitNotes } from "@/features/admin/ai/split";

export type FormatNotesResult =
  | { ok: true; body: FormatNotesBody }
  | { ok: false; error: AiFormatErrorCode };

export interface FormatNotesBody {
  blocks: BlockInstance[];
  meta?: AiMetaSuggestion;
  dropped?: number;
  failedParts?: number;
  totalParts?: number;
  failedText?: string;
}

/**
 * Turns raw notes into blocks. Long notes are split into parts that run in
 * parallel; parts that fail are reported back instead of failing the reply.
 */
export async function formatNotes(
  config: OpenRouterConfig,
  registry: BlockRegistry,
  args: { rawNotes: string; title?: string; blockTypes?: readonly string[] },
): Promise<FormatNotesResult> {
  const catalog = registry.getAiBlockCatalog();
  const { rawNotes, title, blockTypes } = args;
  const parts = splitNotes(rawNotes, AI_FORMAT_LIMITS.partChars);
  const results = await Promise.all(
    parts.map((part, index) =>
      formatPart(config, registry, catalog, {
        rawNotes: part,
        ...(title ? { title } : {}),
        ...(blockTypes ? { blockTypes } : {}),
        ...(parts.length > 1 ? { part: { index, total: parts.length } } : {}),
      }),
    ),
  );

  const done = results.filter((result) => result.ok);
  if (done.length === 0) {
    const [first] = results;
    return { ok: false, error: first.ok ? "invalidModelOutput" : first.error };
  }

  const blocks = mergePartBlocks(done.map((result) => result.blocks));
  const meta = mergePartMeta(done.map((result) => result.meta));
  const dropped = done.reduce((sum, result) => sum + result.dropped, 0);
  const failedText = parts
    .filter((_, index) => !results[index].ok)
    .join("\n\n");

  return {
    ok: true,
    body: {
      blocks,
      ...(meta ? { meta } : {}),
      ...(dropped > 0 ? { dropped } : {}),
      ...(failedText
        ? {
            failedParts: results.length - done.length,
            totalParts: results.length,
            failedText,
          }
        : {}),
    },
  };
}

type PartResult =
  | {
      ok: true;
      blocks: BlockInstance[];
      meta?: AiMetaSuggestion;
      dropped: number;
    }
  | { ok: false; error: AiFormatErrorCode };

async function formatPart(
  config: OpenRouterConfig,
  registry: BlockRegistry,
  catalog: readonly AiBlockCatalogEntry[],
  args: Parameters<typeof buildAiFormatMessages>[0],
): Promise<PartResult> {
  const completion = await requestChatCompletion(
    config,
    buildAiFormatMessages(args, catalog),
  );
  if (!completion.ok) return { ok: false, error: completion.error };
  const result = parseModelBlocks(
    completion.content,
    registry,
    args.blockTypes,
  );
  return result.ok ? result : { ok: false, error: "invalidModelOutput" };
}

function countBlocks(blocks: readonly BlockInstance[]): number {
  return blocks.reduce(
    (sum, block) => sum + 1 + (block.children?.length ?? 0),
    0,
  );
}

/** Joins part results in order, keeping ids unique and the note under its block cap. */
function mergePartBlocks(
  parts: readonly (readonly BlockInstance[])[],
): BlockInstance[] {
  const used = new Set<string>();
  const merged: BlockInstance[] = [];
  let total = 0;
  for (const block of withUniqueIds(parts.flat(), used)) {
    const size = countBlocks([block]);
    if (total + size > NOTE_LIMITS.blocksMax) break;
    total += size;
    merged.push(block);
  }
  return merged;
}

/** Topic from the earliest part that has one; tags pooled across parts. */
function mergePartMeta(
  metas: readonly (AiMetaSuggestion | undefined)[],
): AiMetaSuggestion | undefined {
  const topic = metas.find((meta) => meta?.topic)?.topic;
  const tags = [...new Set(metas.flatMap((meta) => meta?.tags ?? []))].slice(
    0,
    AI_FORMAT_LIMITS.suggestedTagsMax,
  );
  if (!topic && tags.length === 0) return undefined;
  return { ...(topic ? { topic } : {}), ...(tags.length ? { tags } : {}) };
}
