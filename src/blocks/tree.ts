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

export function removeBlock(
  blocks: readonly BlockInstance[],
  id: string
): BlockInstance[] {
  return blocks
    .filter((block) => block.id !== id)
    .map((block) =>
      block.children
        ? { ...block, children: removeBlock(block.children, id) }
        : block
    );
}

export function moveBlock(
  blocks: readonly BlockInstance[],
  id: string,
  direction: -1 | 1
): readonly BlockInstance[] {
  const from = blocks.findIndex((block) => block.id === id);
  if (from >= 0) {
    const to = from + direction;
    if (to < 0 || to >= blocks.length) return blocks;
    const next = [...blocks];
    [next[from], next[to]] = [next[to], next[from]];
    return next;
  }
  let changed = false;
  const next = blocks.map((block) => {
    if (!block.children) return block;
    const children = moveBlock(block.children, id, direction);
    if (children === block.children) return block;
    changed = true;
    return { ...block, children: [...children] };
  });
  return changed ? next : blocks;
}

export function insertAfter(
  blocks: readonly BlockInstance[],
  child: BlockInstance,
  afterId?: string
): BlockInstance[] {
  if (!afterId) return [...blocks, child];
  const index = blocks.findIndex((block) => block.id === afterId);
  if (index < 0) return [...blocks, child];
  return [...blocks.slice(0, index + 1), child, ...blocks.slice(index + 1)];
}

export function appendChild(
  blocks: readonly BlockInstance[],
  parentId: string,
  child: BlockInstance,
  afterId?: string
): BlockInstance[] {
  return blocks.map((block) => {
    if (block.id === parentId) {
      return {
        ...block,
        children: insertAfter(block.children ?? [], child, afterId),
      };
    }
    if (!block.children) return block;
    return {
      ...block,
      children: appendChild(block.children, parentId, child, afterId),
    };
  });
}

export function collectBlocks(
  blocks: readonly BlockInstance[],
  predicate: (block: BlockInstance) => boolean
): BlockInstance[] {
  return blocks.flatMap((block) => [
    ...(predicate(block) ? [block] : []),
    ...(block.children ? collectBlocks(block.children, predicate) : []),
  ]);
}
