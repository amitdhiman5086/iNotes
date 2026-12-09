import { NOTE_LIMITS } from "@/config/constants";
import { blocksWriteSchema } from "@/blocks/schema";
import type { BlockRegistry } from "@/blocks/registry";
import type { BlockInstance } from "@/blocks/types";

export type BlockWriteError =
  | "envelope"
  | "tooMany"
  | "unknownType"
  | "notAllowed"
  | "invalidProps"
  | "childrenNotSupported"
  | "duplicateId";

export type BlockWriteResult =
  | { ok: true; blocks: BlockInstance[] }
  | { ok: false; error: BlockWriteError; path: string };

function stampAiAuthor(blocks: readonly BlockInstance[]): BlockInstance[] {
  return blocks.map((block) => ({
    ...block,
    ...(block.meta ? { meta: { ...block.meta, author: "ai" as const } } : {}),
    ...(block.children ? { children: stampAiAuthor(block.children) } : {}),
  }));
}

export function validateBlocksForWrite(
  registry: BlockRegistry,
  input: unknown,
  existingIds: ReadonlySet<string> = new Set()
): BlockWriteResult {
  const parsed = blocksWriteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "envelope", path: "" };

  const seen = new Set(existingIds);

  function fail(error: BlockWriteError, path: string): BlockWriteResult {
    return { ok: false, error, path };
  }

  function check(
    blocks: readonly BlockInstance[],
    parentPath: string
  ): BlockWriteResult | null {
    for (const [index, block] of blocks.entries()) {
      const path = `${parentPath}[${index}]`;
      if (seen.has(block.id)) return fail("duplicateId", path);
      seen.add(block.id);
      if (seen.size > NOTE_LIMITS.blocksMax) return fail("tooMany", path);

      const definition = registry.get(block.type);
      if (!definition) return fail("unknownType", path);
      if (!definition.ai.allowedInAi) return fail("notAllowed", path);
      if (!definition.validateProps(block.props)) {
        return fail("invalidProps", path);
      }
      if (block.children) {
        if (!definition.supportsChildren) {
          return fail("childrenNotSupported", path);
        }
        const nested = check(block.children, `${path}.children`);
        if (nested) return nested;
      }
    }
    return null;
  }

  const failure = check(parsed.data, "");
  return failure ?? { ok: true, blocks: stampAiAuthor(parsed.data) };
}
