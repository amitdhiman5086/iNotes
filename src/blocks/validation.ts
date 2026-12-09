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
  | "nestedContainer"
  | "duplicateId";

export type BlockWriteResult =
  | { ok: true; blocks: BlockInstance[] }
  | { ok: false; error: BlockWriteError; path: string };

export type BlockWriteMode = "ai" | "owner";

function stampAuthor(
  blocks: readonly BlockInstance[],
  mode: BlockWriteMode
): BlockInstance[] {
  return blocks.map((block) => ({
    ...block,
    meta: {
      ...block.meta,
      author:
        mode === "ai" ? ("ai" as const) : (block.meta?.author ?? "human"),
    },
    ...(block.children
      ? { children: stampAuthor(block.children, mode) }
      : {}),
  }));
}

export function validateBlocksForWrite(
  registry: BlockRegistry,
  input: unknown,
  existingIds: ReadonlySet<string> = new Set(),
  mode: BlockWriteMode = "ai"
): BlockWriteResult {
  const parsed = blocksWriteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "envelope", path: "" };

  const seen = new Set(existingIds);

  function fail(error: BlockWriteError, path: string): BlockWriteResult {
    return { ok: false, error, path };
  }

  function check(
    blocks: readonly BlockInstance[],
    parentPath: string,
    nested = false
  ): BlockWriteResult | null {
    for (const [index, block] of blocks.entries()) {
      const path = `${parentPath}[${index}]`;
      if (seen.has(block.id)) return fail("duplicateId", path);
      seen.add(block.id);
      if (seen.size > NOTE_LIMITS.blocksMax) return fail("tooMany", path);

      const definition = registry.get(block.type);
      if (!definition) return fail("unknownType", path);
      if (mode === "ai" && !definition.ai.allowedInAi) return fail("notAllowed", path);
      if (!definition.validateProps(block.props)) {
        return fail("invalidProps", path);
      }
      if (nested && definition.supportsChildren) {
        return fail("nestedContainer", path);
      }
      if (block.children) {
        if (!definition.supportsChildren) {
          return fail("childrenNotSupported", path);
        }
        const nested = check(block.children, `${path}.children`, true);
        if (nested) return nested;
      }
    }
    return null;
  }

  const failure = check(parsed.data, "");
  return failure ?? { ok: true, blocks: stampAuthor(parsed.data, mode) };
}
