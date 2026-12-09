import type { SupabaseClient } from "@supabase/supabase-js";
import { blockRegistry, type BlockRegistry } from "@/blocks";
import { MCP_PROMPT_CATALOG } from "@/mcp/prompts";
import { createMcpResources } from "@/mcp/resources";
import { MCP_TOOL_CATALOG } from "@/mcp/tools";
import type { McpServerRegistrar } from "@/mcp/types";

export interface RegisterMcpOptions {
  registry?: BlockRegistry;
  getSupabaseClient?: () => Promise<SupabaseClient | null>;
}

export function registerInotesMcpCapabilities(
  registrar: McpServerRegistrar,
  options: RegisterMcpOptions = {}
): void {
  const registry = options.registry ?? blockRegistry;
  const getSupabaseClient = options.getSupabaseClient ?? (async () => null);

  for (const resource of createMcpResources({ registry, getSupabaseClient })) {
    registrar.registerResource(resource);
  }

  for (const tool of MCP_TOOL_CATALOG) {
    registrar.registerTool(tool);
  }

  for (const prompt of MCP_PROMPT_CATALOG) {
    registrar.registerPrompt(prompt);
  }
}
