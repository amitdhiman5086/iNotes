import { collectDiagramBlocks } from "@/blocks";
import { THUMBNAIL_MAX_NODES } from "@/config/constants";
import type { BlockInstance } from "@/blocks/types";
import type { NoteThumbnail } from "@/features/notes/types";

export function getNoteThumbnail(
  blocks: readonly BlockInstance[]
): NoteThumbnail | null {
  for (const block of collectDiagramBlocks(blocks)) {
    if (block.type !== "arrow_flow" && block.type !== "sketch") continue;
    const { nodes } = block.props;
    if (!Array.isArray(nodes) || nodes.length === 0) continue;
    return {
      kind: block.type,
      count: Math.min(nodes.length, THUMBNAIL_MAX_NODES),
    };
  }
  return null;
}
