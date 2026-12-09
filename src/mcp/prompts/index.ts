import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { BlockRegistry } from "@/blocks";
import { NOTE_LIMITS } from "@/config/constants";
import {
  DIAGRAM_BLOCK_TYPES,
  buildExplainWithDiagramPrompt,
  buildFormatRawNotesPrompt,
} from "@/mcp/prompts/templates";
import { MCP_PROMPT_NAMES, type McpPromptDescriptor } from "@/mcp/types";

export const MCP_PROMPT_CATALOG: readonly McpPromptDescriptor[] = [
  {
    name: MCP_PROMPT_NAMES.formatRawNotes,
    title: "Format Raw Notes",
    description:
      "Convert raw owner study notes into registered iNotes blocks while preserving the author voice.",
  },
  {
    name: MCP_PROMPT_NAMES.explainWithDiagram,
    title: "Explain With Diagram",
    description:
      "Generate an arrow_flow or sketch block from a concept explanation using the live block registry.",
  },
];

const formatRawNotesArgs = z.object({
  rawNotes: z.string().min(1).max(NOTE_LIMITS.rawNotesMax),
  title: z.string().max(NOTE_LIMITS.titleMax).optional(),
});

const explainWithDiagramArgs = z.object({
  concept: z.string().min(1).max(NOTE_LIMITS.conceptMax),
  preferredType: z.enum(DIAGRAM_BLOCK_TYPES).optional(),
});

function userMessage(text: string) {
  return {
    messages: [{ role: "user" as const, content: { type: "text" as const, text } }],
  };
}

function descriptorFor(name: string): McpPromptDescriptor {
  const descriptor = MCP_PROMPT_CATALOG.find((prompt) => prompt.name === name);
  if (!descriptor) throw new Error(`Missing MCP prompt descriptor: ${name}`);
  return descriptor;
}

export function registerMcpPrompts(
  server: McpServer,
  registry: BlockRegistry
): void {
  const formatRawNotes = descriptorFor(MCP_PROMPT_NAMES.formatRawNotes);
  server.registerPrompt(
    formatRawNotes.name,
    {
      title: formatRawNotes.title,
      description: formatRawNotes.description,
      argsSchema: formatRawNotesArgs,
    },
    (args) =>
      userMessage(
        buildFormatRawNotesPrompt(args, registry.getAiBlockCatalog())
      )
  );

  const explainWithDiagram = descriptorFor(MCP_PROMPT_NAMES.explainWithDiagram);
  server.registerPrompt(
    explainWithDiagram.name,
    {
      title: explainWithDiagram.title,
      description: explainWithDiagram.description,
      argsSchema: explainWithDiagramArgs,
    },
    (args) =>
      userMessage(
        buildExplainWithDiagramPrompt(args, registry.getAiBlockCatalog())
      )
  );
}
