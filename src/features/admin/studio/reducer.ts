import {
  appendChild,
  collectBlockIds,
  findBlock,
  insertAfter,
  moveBlock,
  removeBlock,
  replaceBlock,
} from "@/blocks/tree";
import type { BlockInstance } from "@/blocks/types";
import { BLOCK_NESTING, NOTE_LIMITS } from "@/config/constants";
import { createBlockId } from "@/features/admin/studio/block-factory";

export type StudioAction =
  | { type: "add"; block: BlockInstance; parentId?: string; afterId?: string }
  | { type: "update"; block: BlockInstance }
  | { type: "move"; id: string; direction: -1 | 1 }
  | { type: "reorder"; id: string; targetId: string }
  | { type: "remove"; id: string }
  | { type: "insertMany"; blocks: readonly BlockInstance[] }
  | { type: "set"; blocks: BlockInstance[] };

function reId(
  blocks: readonly BlockInstance[],
  used: Set<string>
): BlockInstance[] {
  return blocks.map((block) => {
    let id = block.id;
    while (used.has(id)) id = createBlockId();
    used.add(id);
    return {
      ...block,
      id,
      ...(block.children ? { children: reId(block.children, used) } : {}),
    };
  });
}

export interface InsertPlan {
  blocks: BlockInstance[];
  dropped: number;
}

export function planInsert(
  state: BlockInstance[],
  incoming: readonly BlockInstance[]
): InsertPlan {
  const used = collectBlockIds(state);
  const room = NOTE_LIMITS.blocksMax - used.size;
  if (room <= 0) return { blocks: state, dropped: incoming.length };
  const kept = incoming.slice(0, room);
  return {
    blocks: [...state, ...reId(kept, used)],
    dropped: incoming.length - kept.length,
  };
}

function addBlock(
  state: BlockInstance[],
  block: BlockInstance,
  afterId?: string
): BlockInstance[] {
  const used = collectBlockIds(state);
  if (used.size >= NOTE_LIMITS.blocksMax) return state;
  const [next] = reId([block], used);
  return insertAfter(state, next, afterId);
}

function addChild(
  state: BlockInstance[],
  parentId: string,
  block: BlockInstance,
  afterId?: string
): BlockInstance[] {
  const parent = findBlock(state, parentId);
  if (!parent || (parent.children?.length ?? 0) >= BLOCK_NESTING.childrenMax) {
    return state;
  }
  const used = collectBlockIds(state);
  if (used.size >= NOTE_LIMITS.blocksMax) return state;
  const [child] = reId([block], used);
  return appendChild(state, parentId, child, afterId);
}

export function studioReducer(
  state: BlockInstance[],
  action: StudioAction
): BlockInstance[] {
  switch (action.type) {
    case "add":
      return action.parentId
        ? addChild(state, action.parentId, action.block, action.afterId)
        : addBlock(state, action.block, action.afterId);
    case "insertMany":
      return planInsert(state, action.blocks).blocks;
    case "set":
      return action.blocks;
    case "update":
      return replaceBlock(state, action.block.id, action.block);
    case "remove":
      return removeBlock(state, action.id);
    case "move": {
      const moved = moveBlock(state, action.id, action.direction);
      return moved === state ? state : [...moved];
    }
    case "reorder": {
      if (action.id === action.targetId) return state;
      const from = state.findIndex((block) => block.id === action.id);
      const to = state.findIndex((block) => block.id === action.targetId);
      if (from < 0 || to < 0) return state;
      const next = [...state];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    }
  }
}
