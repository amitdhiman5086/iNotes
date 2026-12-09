import {
  validateBlocksForWrite,
  type BlockInstance,
  type BlockRegistry,
} from "@/blocks";

export type ParsedModelBlocks =
  | { ok: true; blocks: BlockInstance[] }
  | { ok: false };

const FENCE_PATTERN = /^```(?:json)?\s*\n?([\s\S]*?)\n?\s*```$/;

function unwrap(content: string): unknown {
  const trimmed = content.trim();
  const fenced = FENCE_PATTERN.exec(trimmed);
  return JSON.parse(fenced ? fenced[1] : trimmed);
}

function usesOnlyTypes(
  blocks: readonly BlockInstance[],
  allowed: ReadonlySet<string>
): boolean {
  return blocks.every(
    (block) =>
      allowed.has(block.type) &&
      (!block.children || usesOnlyTypes(block.children, allowed))
  );
}

export function parseModelBlocks(
  content: unknown,
  registry: BlockRegistry,
  allowedTypes?: readonly string[]
): ParsedModelBlocks {
  if (typeof content !== "string") return { ok: false };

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
