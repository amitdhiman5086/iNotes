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
