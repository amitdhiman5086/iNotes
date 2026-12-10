import { AI_FORMAT_LIMITS } from "@/config/constants";
import { parseAiMeta, type AiMetaSuggestion } from "@/features/admin/ai/meta-schema";
import { createBlockId } from "@/features/admin/studio/block-factory";
import {
  validateBlocksForWrite,
  type BlockInstance,
  type BlockRegistry,
} from "@/blocks";

export type ParsedModelBlocks =
  | {
      ok: true;
      blocks: BlockInstance[];
      meta?: AiMetaSuggestion;
      /** Blocks (or container children) left out because they broke a rule. */
      dropped: number;
    }
  | { ok: false };

const FENCE = "```";

function unwrap(content: string): unknown {
  const trimmed = content.trim();
  if (!trimmed.startsWith(FENCE) || !trimmed.endsWith(FENCE)) {
    return JSON.parse(trimmed);
  }
  let inner = trimmed.slice(FENCE.length, trimmed.length - FENCE.length);
  if (inner.slice(0, 4).toLowerCase() === "json") inner = inner.slice(4);
  return JSON.parse(inner.trim());
}

function usesOnlyTypes(
  blocks: readonly BlockInstance[],
  allowed: ReadonlySet<string>,
): boolean {
  return blocks.every(
    (block) =>
      allowed.has(block.type) &&
      (!block.children || usesOnlyTypes(block.children, allowed)),
  );
}

/** Gives every block an id not yet in `used`, keeping ids that are free. */
export function withUniqueIds(
  blocks: readonly BlockInstance[],
  used: Set<string> = new Set(),
): BlockInstance[] {
  return blocks.map((block) => {
    let id = block.id;
    while (used.has(id)) id = createBlockId();
    used.add(id);
    return {
      ...block,
      id,
      ...(block.children
        ? { children: withUniqueIds(block.children, used) }
        : {}),
    };
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validateOne(
  registry: BlockRegistry,
  raw: unknown,
): BlockInstance | null {
  const result = validateBlocksForWrite(registry, [raw]);
  return result.ok ? result.blocks[0] : null;
}

/**
 * Keeps one model block if it is valid. A container that fails only because
 * of some children keeps its valid children instead of being thrown away.
 */
function salvageBlock(
  registry: BlockRegistry,
  raw: unknown,
): { block: BlockInstance | null; dropped: number } {
  const whole = validateOne(registry, raw);
  if (whole) return { block: whole, dropped: 0 };
  if (!isRecord(raw) || !Array.isArray(raw.children)) {
    return { block: null, dropped: 1 };
  }
  const children = raw.children.filter((child) =>
    validateOne(registry, { ...raw, children: [child] }),
  );
  const trimmed =
    children.length > 0 ? validateOne(registry, { ...raw, children }) : null;
  return trimmed
    ? { block: trimmed, dropped: raw.children.length - children.length }
    : { block: null, dropped: 1 };
}

/**
 * Validates model output one block at a time so a single bad block costs
 * only that block, never the whole reply.
 */
export function salvageModelBlocks(
  registry: BlockRegistry,
  candidate: unknown,
  allowedTypes?: readonly string[],
): { blocks: BlockInstance[]; dropped: number } {
  const all = validateBlocksForWrite(registry, candidate);
  const allowed = allowedTypes ? new Set(allowedTypes) : null;
  if (all.ok && (!allowed || usesOnlyTypes(all.blocks, allowed))) {
    return { blocks: all.blocks, dropped: 0 };
  }
  if (!Array.isArray(candidate)) return { blocks: [], dropped: 0 };

  const blocks: BlockInstance[] = [];
  let dropped = 0;
  for (const raw of candidate) {
    const result = salvageBlock(registry, raw);
    dropped += result.dropped;
    if (!result.block) continue;
    if (allowed && !usesOnlyTypes([result.block], allowed)) {
      dropped += 1;
      continue;
    }
    blocks.push(result.block);
  }
  return { blocks: withUniqueIds(blocks), dropped };
}

export function parseModelBlocks(
  content: unknown,
  registry: BlockRegistry,
  allowedTypes?: readonly string[],
): ParsedModelBlocks {
  if (
    typeof content !== "string" ||
    content.length > AI_FORMAT_LIMITS.modelContentMaxChars
  ) {
    return { ok: false };
  }

  let json: unknown;
  try {
    json = unwrap(content);
  } catch {
    return { ok: false };
  }

  const envelope =
    json !== null && typeof json === "object" && "blocks" in json
      ? json
      : null;
  const candidate = envelope ? envelope.blocks : json;
  const meta =
    envelope && "note" in envelope ? parseAiMeta(envelope.note) : undefined;

  const { blocks, dropped } = salvageModelBlocks(
    registry,
    candidate,
    allowedTypes,
  );
  if (blocks.length === 0) return { ok: false };
  return meta
    ? { ok: true, blocks, meta, dropped }
    : { ok: true, blocks, dropped };
}
