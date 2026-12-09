import { blockRegistry } from "@/blocks";
import { createBlockTools } from "@/mcp/tools/blocks";
import { createFolderTool } from "@/mcp/tools/folders";
import { createNoteTool } from "@/mcp/tools/notes";
import { createReadTools } from "@/mcp/tools/read";
import type { ToolRuntime } from "@/mcp/tools/runtime";
import type { McpDeps, McpToolDefinition } from "@/mcp/types";

export { MCP_TOOL_CATALOG } from "@/mcp/tools/catalog";

export function createMcpTools(deps: McpDeps): McpToolDefinition[] {
  const runtime: ToolRuntime = {
    registry: deps.registry ?? blockRegistry,
    getOwnerContext: deps.getOwnerContext ?? (async () => null),
    revalidate: deps.revalidate ?? (() => undefined),
  };
  const read = createReadTools(runtime);
  const blocks = createBlockTools(runtime);
  return [
    read.listBlocks,
    read.getBlockDefinition,
    read.listFolders,
    createFolderTool(runtime),
    createNoteTool(runtime),
    blocks.appendBlocks,
    blocks.updateBlock,
    blocks.reorderBlocks,
  ];
}
