import { collectBlockIds } from "@/blocks/tree";
import type { BlockInstance } from "@/blocks/types";
import { NOTE_LIMITS } from "@/config/constants";
import { createBlockId } from "@/features/admin/studio/block-factory";

export type StudioAction =
  | { type: "add"; block: BlockInstance }
  | { type: "update"; block: BlockInstance }
  | { type: "move"; id: string; direction: -1 | 1 }
  | { type: "remove"; id: string }
  | { type: "insertMany"; blocks: readonly BlockInstance[] };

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

export function studioReducer(
  state: BlockInstance[],
  action: StudioAction
): BlockInstance[] {
  switch (action.type) {
    case "add":
      return planInsert(state, [action.block]).blocks;
    case "insertMany":
      return planInsert(state, action.blocks).blocks;
    case "update":
      return state.map((block) =>
        block.id === action.block.id ? action.block : block
      );
    case "remove":
      return state.filter((block) => block.id !== action.id);
    case "move": {
      const from = state.findIndex((block) => block.id === action.id);
      const to = from + action.direction;
      if (from < 0 || to < 0 || to >= state.length) return state;
      const next = [...state];
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    }
  }
}
