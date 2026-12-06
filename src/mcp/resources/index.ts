import { blockRegistry, type BlockRegistry } from "@/blocks";
import { MCP_RESOURCE_URIS, type McpResourceDescriptor } from "@/mcp/types";

export function createMcpResources(
  registry: BlockRegistry = blockRegistry
): McpResourceDescriptor[] {
  return [
    {
      name: "blocks_registry",
      uri: MCP_RESOURCE_URIS.blocksRegistry,
      description:
        "Full machine-readable catalog of registered iNotes blocks, schemas, and examples.",
      mimeType: "application/json",
      read: () => JSON.stringify(registry.getAiBlockCatalog(), null, 2),
    },
    {
      name: "block_by_type",
      uri: MCP_RESOURCE_URIS.blockByType,
      description:
        "Single registered block definition, prop schema, and usage examples by type.",
      mimeType: "application/json",
    },
    {
      name: "folders_tree",
      uri: MCP_RESOURCE_URIS.foldersTree,
      description: "Hierarchical Series and Chapters folder tree for iNotes.",
      mimeType: "application/json",
    },
    {
      name: "note_by_slug",
      uri: MCP_RESOURCE_URIS.noteBySlug,
      description: "Structured JSON blocks and metadata for a single note.",
      mimeType: "application/json",
    },
  ];
}
