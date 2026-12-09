import { z } from "zod";
import { MCP_TEMPLATE_INPUT_MAX } from "@/config/constants";
import { getOwnerFolderTree } from "@/features/folders/queries";
import { toolError, toolOk } from "@/mcp/tools/result";
import {
  defineMcpTool,
  withOwner,
  type ToolRuntime,
} from "@/mcp/tools/runtime";
import { MCP_TOOL_NAMES, type McpToolDefinition } from "@/mcp/types";

export function createReadTools(runtime: ToolRuntime): {
  listBlocks: McpToolDefinition;
  getBlockDefinition: McpToolDefinition;
  listFolders: McpToolDefinition;
} {
  return {
    listBlocks: defineMcpTool(
      MCP_TOOL_NAMES.listBlocks,
      z.object({}),
      async () => toolOk(runtime.registry.getAiBlockCatalog())
    ),
    getBlockDefinition: defineMcpTool(
      MCP_TOOL_NAMES.getBlockDefinition,
      z.object({ type: z.string().min(1).max(MCP_TEMPLATE_INPUT_MAX) }),
      async ({ type }) => {
        const entry = runtime.registry
          .getAiBlockCatalog()
          .find((candidate) => candidate.type === type);
        return entry ? toolOk(entry) : toolError("notFound");
      }
    ),
    listFolders: defineMcpTool(
      MCP_TOOL_NAMES.listFolders,
      z.object({}),
      async () =>
        withOwner(runtime, async ({ client, ownerId }) =>
          toolOk(await getOwnerFolderTree(client, ownerId))
        )
    ),
  };
}
