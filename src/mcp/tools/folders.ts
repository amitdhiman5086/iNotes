import { z } from "zod";
import { FOLDER_LIMITS } from "@/config/constants";
import {
  insertOwnerFolder,
  ownerFolderExists,
} from "@/features/folders/mutations";
import { parseFolderInput } from "@/features/folders/validation";
import { toolError, toolOk } from "@/mcp/tools/result";
import {
  defineMcpTool,
  withOwner,
  type ToolRuntime,
} from "@/mcp/tools/runtime";
import { MCP_TOOL_NAMES, type McpToolDefinition } from "@/mcp/types";

const createFolderInput = z.object({
  title: z.string().min(1).max(FOLDER_LIMITS.titleMax),
  slug: z.string().max(FOLDER_LIMITS.slugMax).optional(),
  parentId: z.uuid().nullable().optional(),
  position: z.number().int().min(0).max(FOLDER_LIMITS.positionMax).default(0),
  published: z.boolean().default(false),
});

export function createFolderTool(runtime: ToolRuntime): McpToolDefinition {
  return defineMcpTool(
    MCP_TOOL_NAMES.createFolder,
    createFolderInput,
    async (input) => {
      const parsed = parseFolderInput({
        ...input,
        parentId: input.parentId ?? null,
      });
      if (!parsed) return toolError("invalid");

      return withOwner(runtime, async ({ client, ownerId }) => {
        if (parsed.parentId !== null) {
          const parent = await ownerFolderExists(
            client,
            ownerId,
            parsed.parentId
          );
          if (!parent.ok) return toolError(parent.error);
          if (!parent.data) return toolError("invalid");
        }

        const created = await insertOwnerFolder(client, ownerId, parsed);
        if (!created.ok) return toolError(created.error);

        runtime.revalidate();
        return toolOk({ id: created.data.id, slug: parsed.slug });
      });
    }
  );
}
