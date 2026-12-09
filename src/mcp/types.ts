import type { McpServer } from "@modelcontextprotocol/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { BlockRegistry } from "@/blocks";
import { ROUTES } from "@/config/constants";

export const MCP_SERVER_INFO = {
  name: "inotes-mcp",
  transport: "streamable-http",
  endpoint: ROUTES.apiMcp,
} as const;

export const MCP_SERVER_VERSION = "0.1.0";

export const MCP_OWNER_CLIENT_ID = "inotes-owner";

export const MCP_RESOURCE_URIS = {
  blocksRegistry: "inotes://blocks/registry",
  blockByType: "inotes://blocks/{type}",
  foldersTree: "inotes://folders/tree",
  noteBySlug: "inotes://notes/{slug}",
} as const;

export const MCP_TOOL_NAMES = {
  listBlocks: "list_blocks",
  getBlockDefinition: "get_block_definition",
  listFolders: "list_folders",
  createFolder: "create_folder",
  createNote: "create_note",
  appendBlocks: "append_blocks",
  updateBlock: "update_block",
  reorderBlocks: "reorder_blocks",
  publishNote: "publish_note",
} as const;

export type McpToolName = (typeof MCP_TOOL_NAMES)[keyof typeof MCP_TOOL_NAMES];

export const MCP_PROMPT_NAMES = {
  formatRawNotes: "format_raw_notes",
  explainWithDiagram: "explain_with_diagram",
} as const;

export interface McpToolAnnotations {
  readOnlyHint: boolean;
  destructiveHint: boolean;
  idempotentHint: boolean;
}

export interface McpResourceDescriptor {
  name: string;
  uri: string;
  description: string;
  mimeType: string;
  read: (variables: Record<string, string>) => Promise<string | null>;
}

export interface McpToolDescriptor {
  name: string;
  title: string;
  description: string;
  requiresAuth: boolean;
  annotations: McpToolAnnotations;
}

export interface McpToolDefinition extends McpToolDescriptor {
  register: (server: McpServer) => void;
}

export interface McpOwnerContext {
  client: SupabaseClient;
  ownerId: string;
}

export interface McpDeps {
  registry?: BlockRegistry;
  getSupabaseClient: () => Promise<SupabaseClient | null>;
  getOwnerContext?: () => Promise<McpOwnerContext | null>;
  revalidate?: () => void;
}

export interface McpPromptDescriptor {
  name: string;
  title: string;
  description: string;
}

export interface McpServerRegistrar {
  registerResource: (resource: McpResourceDescriptor) => void;
  registerTool: (tool: McpToolDescriptor) => void;
  registerPrompt: (prompt: McpPromptDescriptor) => void;
}
