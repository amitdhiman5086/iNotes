import { z } from "zod";
import { blockWriteInstanceSchema, validateBlocksForWrite } from "@/blocks";
import {
  FOLDER_LIMITS,
  NOTE_DEFAULT_TOPIC,
  NOTE_LIMITS,
} from "@/config/constants";
import { ownerFolderExists } from "@/features/folders/mutations";
import { isSlug, slugify } from "@/features/folders/validation";
import { insertOwnerNote, setOwnerNoteStatus } from "@/features/notes/mutations";
import { toolError, toolOk } from "@/mcp/tools/result";
import {
  defineMcpTool,
  withOwner,
  type ToolRuntime,
} from "@/mcp/tools/runtime";
import { MCP_TOOL_NAMES, type McpToolDefinition } from "@/mcp/types";

const createNoteInput = z.object({
  title: z.string().min(1).max(NOTE_LIMITS.titleMax),
  slug: z.string().max(FOLDER_LIMITS.slugMax).optional(),
  folderId: z.uuid().nullable().optional(),
  topic: z.string().min(1).max(NOTE_LIMITS.topicMax).default(NOTE_DEFAULT_TOPIC),
  tags: z
    .array(z.string().min(1).max(NOTE_LIMITS.tagMax))
    .max(NOTE_LIMITS.tagsMax)
    .default([]),
  position: z.number().int().min(0).max(FOLDER_LIMITS.positionMax).default(0),
  blocks: z.array(blockWriteInstanceSchema).max(NOTE_LIMITS.blocksMax),
});

export function createNoteTool(runtime: ToolRuntime): McpToolDefinition {
  return defineMcpTool(
    MCP_TOOL_NAMES.createNote,
    createNoteInput,
    async (input) => {
      const title = input.title.trim();
      const slug = input.slug?.trim() || slugify(title);
      if (!title || !isSlug(slug)) return toolError("invalid");

      const validated = validateBlocksForWrite(runtime.registry, input.blocks);
      if (!validated.ok) return toolError("invalid");

      return withOwner(runtime, async ({ client, ownerId }) => {
        const folderId = input.folderId ?? null;
        if (folderId !== null) {
          const folder = await ownerFolderExists(client, ownerId, folderId);
          if (!folder.ok) return toolError(folder.error);
          if (!folder.data) return toolError("invalid");
        }

        const created = await insertOwnerNote(client, ownerId, {
          title,
          slug,
          topic: input.topic,
          tags: input.tags,
          folderId,
          position: input.position,
          blocks: validated.blocks,
        });
        if (!created.ok) return toolError(created.error);

        runtime.revalidate();
        return toolOk({ id: created.data.id, slug });
      });
    }
  );
}

const publishNoteInput = z.object({
  noteId: z.uuid(),
  published: z.boolean(),
});

export function publishNoteTool(runtime: ToolRuntime): McpToolDefinition {
  return defineMcpTool(
    MCP_TOOL_NAMES.publishNote,
    publishNoteInput,
    ({ noteId, published }) =>
      withOwner(runtime, async ({ client, ownerId }) => {
        const result = await setOwnerNoteStatus(
          client,
          ownerId,
          noteId,
          published
        );
        if (!result.ok) return toolError(result.error);

        runtime.revalidate();
        return toolOk({ id: noteId, published });
      })
  );
}
