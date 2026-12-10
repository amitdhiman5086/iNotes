import {
  appendChild,
  collectBlockIds,
  findBlock,
  moveBlock,
  removeBlock,
  replaceBlock,
} from "@/blocks/tree";
import type { BlockInstance } from "@/blocks/types";
import { BLOCK_NESTING, NOTE_LIMITS } from "@/config/constants";
import { createBlockId } from "@/features/admin/studio/block-factory";

export type StudioAction =
  | { type: "add"; block: BlockInstance; parentId?: string }
  | { type: "update"; block: BlockInstance }
  | { type: "move"; id: string; direction: -1 | 1 }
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

function addChild(
  state: BlockInstance[],
  parentId: string,
  block: BlockInstance
): BlockInstance[] {
  const parent = findBlock(state, parentId);
  if (!parent || (parent.children?.length ?? 0) >= BLOCK_NESTING.childrenMax) {
    return state;
  }
  const used = collectBlockIds(state);
  if (used.size >= NOTE_LIMITS.blocksMax) return state;
  const [child] = reId([block], used);
  return appendChild(state, parentId, child);
}

export function studioReducer(
  state: BlockInstance[],
  action: StudioAction
): BlockInstance[] {
  switch (action.type) {
    case "add":
      return action.parentId
        ? addChild(state, action.parentId, action.block)
        : planInsert(state, [action.block]).blocks;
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
  }
}
