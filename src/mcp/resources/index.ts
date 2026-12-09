import type { SupabaseClient } from "@supabase/supabase-js";
import { blockRegistry, type BlockRegistry } from "@/blocks";
import { getPublishedFolderTree } from "@/features/folders/queries";
import { getPublishedNoteBySlug } from "@/features/notes/queries";
import { MCP_RESOURCE_URIS, type McpResourceDescriptor } from "@/mcp/types";

export interface McpResourceDeps {
  registry?: BlockRegistry;
  getSupabaseClient: () => Promise<SupabaseClient | null>;
}

const JSON_MIME_TYPE = "application/json";

function toJson(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

export function createMcpResources({
  registry = blockRegistry,
  getSupabaseClient,
}: McpResourceDeps): McpResourceDescriptor[] {
  async function requireClient(): Promise<SupabaseClient> {
    const client = await getSupabaseClient();
    if (!client) throw new Error("Supabase is not configured");
    return client;
  }

  return [
    {
      name: "blocks_registry",
      uri: MCP_RESOURCE_URIS.blocksRegistry,
      description:
        "Full machine-readable catalog of registered iNotes blocks, schemas, and examples.",
      mimeType: JSON_MIME_TYPE,
      read: async () => toJson(registry.getAiBlockCatalog()),
    },
    {
      name: "block_by_type",
      uri: MCP_RESOURCE_URIS.blockByType,
      description:
        "Single registered block definition, prop schema, and usage examples by type.",
      mimeType: JSON_MIME_TYPE,
      read: async ({ type }) => {
        const entry = registry
          .getAiBlockCatalog()
          .find((candidate) => candidate.type === type);
        return entry ? toJson(entry) : null;
      },
    },
    {
      name: "folders_tree",
      uri: MCP_RESOURCE_URIS.foldersTree,
      description: "Hierarchical Series and Chapters folder tree for iNotes.",
      mimeType: JSON_MIME_TYPE,
      read: async () => toJson(await getPublishedFolderTree(await requireClient())),
    },
    {
      name: "note_by_slug",
      uri: MCP_RESOURCE_URIS.noteBySlug,
      description: "Structured JSON blocks and metadata for a single note.",
      mimeType: JSON_MIME_TYPE,
      read: async ({ slug }) => {
        const note = await getPublishedNoteBySlug(await requireClient(), slug);
        return note ? toJson(note) : null;
      },
    },
  ];
}
