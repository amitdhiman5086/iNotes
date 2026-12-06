export { extractBearerToken, verifyMcpBearerToken } from "@/mcp/auth";
export { MCP_PROMPT_CATALOG } from "@/mcp/prompts";
export { createMcpResources } from "@/mcp/resources";
export { registerInotesMcpCapabilities } from "@/mcp/server";
export { MCP_TOOL_CATALOG } from "@/mcp/tools";
export {
  MCP_PROMPT_NAMES,
  MCP_RESOURCE_URIS,
  MCP_SERVER_INFO,
  MCP_TOOL_NAMES,
} from "@/mcp/types";
export type {
  McpPromptDescriptor,
  McpResourceDescriptor,
  McpServerRegistrar,
  McpToolAnnotations,
  McpToolDescriptor,
} from "@/mcp/types";
