import type { BlockInstance } from "@/blocks/types";

export function collectBlockIds(blocks: readonly BlockInstance[]): Set<string> {
  const ids = new Set<string>();
  const visit = (nodes: readonly BlockInstance[]) => {
    for (const node of nodes) {
      ids.add(node.id);
      if (node.children) visit(node.children);
    }
  };
  visit(blocks);
  return ids;
}

export function findBlock(
  blocks: readonly BlockInstance[],
  id: string
): BlockInstance | null {
  for (const block of blocks) {
    if (block.id === id) return block;
    const nested = block.children ? findBlock(block.children, id) : null;
    if (nested) return nested;
  }
  return null;
}

export function replaceBlock(
  blocks: readonly BlockInstance[],
  id: string,
  next: BlockInstance
): BlockInstance[] {
  return blocks.map((block) => {
    if (block.id === id) return next;
    if (!block.children) return block;
    return { ...block, children: replaceBlock(block.children, id, next) };
  });
}
