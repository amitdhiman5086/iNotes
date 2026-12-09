import type { BlockRegistry } from "@/blocks/registry";
import type { BlockInstance } from "@/blocks/types";
import { BLOCK_ID_PREFIX } from "@/config/constants";

export function createBlockId(): string {
  return `${BLOCK_ID_PREFIX}${crypto.randomUUID()}`;
}

export function createDefaultBlock(
  registry: BlockRegistry,
  type: string
): BlockInstance | null {
  const example = registry.get(type)?.ai.examples[0];
  if (!example) return null;
  return {
    id: createBlockId(),
    type,
    props: structuredClone(example.block.props),
    meta: { author: "human" },
  };
}
