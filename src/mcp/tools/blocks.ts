import { z } from "zod";
import {
  blockWriteMetaSchema,
  blockWriteInstanceSchema,
  collectBlockIds,
  findBlock,
  replaceBlock,
  validateBlocksForWrite,
  type BlockInstance,
} from "@/blocks";
import { BLOCK_LIMITS, NOTE_LIMITS } from "@/config/constants";
import {
  getOwnerNoteBlocks,
  saveOwnerNoteBlocks,
} from "@/features/notes/mutations";
import { toolError, toolOk } from "@/mcp/tools/result";
import {
  defineMcpTool,
  withOwner,
  type ToolRuntime,
} from "@/mcp/tools/runtime";
import { MCP_TOOL_NAMES, type McpToolDefinition } from "@/mcp/types";

const blockId = z.string().min(1).max(BLOCK_LIMITS.idMax);

const appendBlocksInput = z.object({
  noteId: z.uuid(),
  blocks: z.array(blockWriteInstanceSchema).min(1).max(NOTE_LIMITS.blocksMax),
});

const updateBlockInput = z
  .object({
    noteId: z.uuid(),
    blockId,
    props: z.record(z.string(), z.unknown()).optional(),
    meta: blockWriteMetaSchema.optional(),
  })
  .refine((input) => input.props !== undefined || input.meta !== undefined);

const reorderBlocksInput = z.object({
  noteId: z.uuid(),
  blockIds: z.array(blockId).min(1).max(NOTE_LIMITS.blocksMax),
});

export function createBlockTools(runtime: ToolRuntime): {
  appendBlocks: McpToolDefinition;
  updateBlock: McpToolDefinition;
  reorderBlocks: McpToolDefinition;
} {
  return {
    appendBlocks: defineMcpTool(
      MCP_TOOL_NAMES.appendBlocks,
      appendBlocksInput,
      ({ noteId, blocks }) =>
        withOwner(runtime, async ({ client, ownerId }) => {
          const stored = await getOwnerNoteBlocks(client, ownerId, noteId);
          if (!stored.ok) return toolError(stored.error);

          const validated = validateBlocksForWrite(
            runtime.registry,
            blocks,
            collectBlockIds(stored.data.blocks)
          );
          if (!validated.ok) return toolError("invalid");

          const next = [...stored.data.blocks, ...validated.blocks];
          const saved = await saveOwnerNoteBlocks(
            client,
            ownerId,
            noteId,
            next,
            stored.data.updatedAt
          );
          if (!saved.ok) return toolError(saved.error);

          runtime.revalidate();
          return toolOk({ id: noteId, blockCount: next.length });
        })
    ),

    updateBlock: defineMcpTool(
      MCP_TOOL_NAMES.updateBlock,
      updateBlockInput,
      ({ noteId, blockId: targetId, props, meta }) =>
        withOwner(runtime, async ({ client, ownerId }) => {
          const stored = await getOwnerNoteBlocks(client, ownerId, noteId);
          if (!stored.ok) return toolError(stored.error);

          const current = findBlock(stored.data.blocks, targetId);
          if (!current) return toolError("notFound");

          const updated: BlockInstance = {
            ...current,
            props: props ?? current.props,
            ...(meta ? { meta: { ...current.meta, ...meta, author: "ai" as const } } : {}),
          };
          const checked = validateBlocksForWrite(runtime.registry, [
            { ...updated, children: undefined, meta: undefined },
          ]);
          if (!checked.ok) return toolError("invalid");

          const next = replaceBlock(stored.data.blocks, targetId, updated);
          const saved = await saveOwnerNoteBlocks(
            client,
            ownerId,
            noteId,
            next,
            stored.data.updatedAt
          );
          if (!saved.ok) return toolError(saved.error);

          runtime.revalidate();
          return toolOk({ id: noteId, blockId: targetId });
        })
    ),

    reorderBlocks: defineMcpTool(
      MCP_TOOL_NAMES.reorderBlocks,
      reorderBlocksInput,
      ({ noteId, blockIds }) =>
        withOwner(runtime, async ({ client, ownerId }) => {
          const stored = await getOwnerNoteBlocks(client, ownerId, noteId);
          if (!stored.ok) return toolError(stored.error);

          const byId = new Map(
            stored.data.blocks.map((block) => [block.id, block])
          );
          const isPermutation =
            blockIds.length === stored.data.blocks.length &&
            blockIds.length === byId.size &&
            new Set(blockIds).size === blockIds.length &&
            blockIds.every((id) => byId.has(id));
          if (!isPermutation) return toolError("invalid");

          const next = blockIds.flatMap((id) => byId.get(id) ?? []);
          const saved = await saveOwnerNoteBlocks(
            client,
            ownerId,
            noteId,
            next,
            stored.data.updatedAt
          );
          if (!saved.ok) return toolError(saved.error);

          runtime.revalidate();
          return toolOk({ id: noteId, blockCount: next.length });
        })
    ),
  };
}
