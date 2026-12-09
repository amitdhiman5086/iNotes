import { AI_FORMAT_LIMITS } from "@/config/constants";
import {
  validateBlocksForWrite,
  type BlockInstance,
  type BlockRegistry,
} from "@/blocks";

export type ParsedModelBlocks =
  { ok: true; blocks: BlockInstance[] } | { ok: false };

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

  const candidate =
    json !== null && typeof json === "object" && "blocks" in json
      ? json.blocks
      : json;

  const result = validateBlocksForWrite(registry, candidate);
  if (!result.ok) return { ok: false };
  if (allowedTypes && !usesOnlyTypes(result.blocks, new Set(allowedTypes))) {
    return { ok: false };
  }
  return { ok: true, blocks: result.blocks };
}
