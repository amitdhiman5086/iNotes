import { MCP_TOOL_NAMES, type McpToolDescriptor } from "@/mcp/types";

export const MCP_TOOL_CATALOG: readonly McpToolDescriptor[] = [
  {
    name: MCP_TOOL_NAMES.listBlocks,
    title: "List Registered Blocks",
    description:
      "Return all AI-allowed block definitions from the iNotes block registry.",
    requiresAuth: false,
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
    },
  },
  {
    name: MCP_TOOL_NAMES.getBlockDefinition,
    title: "Get Block Definition",
    description:
      "Return schema, usage guidance, and examples for one block type.",
    requiresAuth: false,
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
    },
  },
  {
    name: MCP_TOOL_NAMES.listFolders,
    title: "List Folders",
    description:
      "Return the hierarchical Series and Chapters folder tree.",
    requiresAuth: false,
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
    },
  },
  {
    name: MCP_TOOL_NAMES.createFolder,
    title: "Create Folder",
    description: "Create a new top-level Series or nested Chapter folder.",
    requiresAuth: true,
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
    },
  },
  {
    name: MCP_TOOL_NAMES.createNote,
    title: "Create Note",
    description:
      "Create a new draft note with registry-validated JSON blocks.",
    requiresAuth: true,
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
    },
  },
  {
    name: MCP_TOOL_NAMES.appendBlocks,
    title: "Append Blocks",
    description:
      "Validate and append one or more registered blocks to an existing note.",
    requiresAuth: true,
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
    },
  },
  {
    name: MCP_TOOL_NAMES.updateBlock,
    title: "Update Block",
    description:
      "Update props or metadata for a single block identified by its block id.",
    requiresAuth: true,
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
    },
  },
  {
    name: MCP_TOOL_NAMES.reorderBlocks,
    title: "Reorder Blocks",
    description: "Reorder blocks within a note using an ordered list of block ids.",
    requiresAuth: true,
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
    },
  },
  {
    name: MCP_TOOL_NAMES.publishNote,
    title: "Publish Note",
    description: "Toggle a note between draft and published visibility.",
    requiresAuth: true,
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
    },
  },
];
