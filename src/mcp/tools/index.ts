import { blockRegistry } from "@/blocks";
import { createBlockTools } from "@/mcp/tools/blocks";
import { createFolderTool } from "@/mcp/tools/folders";
import { createNoteTool, publishNoteTool } from "@/mcp/tools/notes";
import { createReadTools } from "@/mcp/tools/read";
import type { ToolRuntime } from "@/mcp/tools/runtime";
import {
  MCP_TOOL_NAMES,
  type McpDeps,
  type McpToolDefinition,
  type McpToolName,
} from "@/mcp/types";

export { MCP_TOOL_CATALOG } from "@/mcp/tools/catalog";

export function createMcpTools(deps: McpDeps): McpToolDefinition[] {
  const runtime: ToolRuntime = {
    registry: deps.registry ?? blockRegistry,
    getOwnerContext: deps.getOwnerContext ?? (async () => null),
    revalidate: deps.revalidate ?? (() => undefined),
  };
  const read = createReadTools(runtime);
  const blocks = createBlockTools(runtime);

  const tools: { [K in McpToolName]: McpToolDefinition } = {
    [MCP_TOOL_NAMES.listBlocks]: read.listBlocks,
    [MCP_TOOL_NAMES.getBlockDefinition]: read.getBlockDefinition,
    [MCP_TOOL_NAMES.listFolders]: read.listFolders,
    [MCP_TOOL_NAMES.createFolder]: createFolderTool(runtime),
    [MCP_TOOL_NAMES.createNote]: createNoteTool(runtime),
    [MCP_TOOL_NAMES.appendBlocks]: blocks.appendBlocks,
    [MCP_TOOL_NAMES.updateBlock]: blocks.updateBlock,
    [MCP_TOOL_NAMES.reorderBlocks]: blocks.reorderBlocks,
    [MCP_TOOL_NAMES.publishNote]: publishNoteTool(runtime),
  };
  return Object.values(tools);
}
