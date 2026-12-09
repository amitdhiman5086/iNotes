import { describe, expect, it } from "vitest";
import { createBlockRegistry, defineBlock } from "@/blocks";
import { ROUTES } from "@/config/constants";
import {
  MCP_PROMPT_NAMES,
  MCP_RESOURCE_URIS,
  MCP_SERVER_INFO,
  MCP_TOOL_NAMES,
  extractBearerToken,
  registerInotesMcpCapabilities,
  verifyMcpBearerToken,
  type McpPromptDescriptor,
  type McpResourceDescriptor,
  type McpToolDescriptor,
} from "@/mcp";

describe("MCP bearer auth helpers", () => {
  it("extracts bearer tokens case-insensitively and rejects malformed headers", () => {
    expect(extractBearerToken("Bearer secret-123")).toBe("secret-123");
    expect(extractBearerToken("bearer token_abc")).toBe("token_abc");
    expect(extractBearerToken("Basic abc123")).toBeNull();
    expect(extractBearerToken("Bearer ")).toBeNull();
    expect(extractBearerToken(null)).toBeNull();
  });

  it("verifies bearer tokens with timing-safe comparison", () => {
    expect(verifyMcpBearerToken("my-token", "my-token")).toBe(true);
    expect(verifyMcpBearerToken("my-token", "other-token")).toBe(false);
    expect(verifyMcpBearerToken("short", "much-longer-secret")).toBe(false);
    expect(verifyMcpBearerToken("", "my-token")).toBe(false);
    expect(verifyMcpBearerToken("my-token", undefined)).toBe(false);
  });
});

describe("MCP 2.0 capability registration", () => {
  it("declares Streamable HTTP endpoint and registers resources, tools, and prompts", async () => {
    expect(MCP_SERVER_INFO).toEqual({
      name: "inotes-mcp",
      transport: "streamable-http",
      endpoint: ROUTES.apiMcp,
    });

    const registry = createBlockRegistry([
      defineBlock<{ text: string }>({
        type: "paragraph",
        label: "Paragraph",
        category: "text",
        validateProps: (v): v is { text: string } =>
          typeof v === "object" &&
          v !== null &&
          typeof (v as { text: string }).text === "string",
        render: () => null,
        ai: {
          description: "Body paragraph",
          whenToUse: "Write author notes",
          propSchema: { type: "object", required: ["text"] },
          examples: [],
          allowedInAi: true,
        },
        toPlainText: (b) => b.props.text,
      }),
    ]);

    const resources: McpResourceDescriptor[] = [];
    const tools: McpToolDescriptor[] = [];
    const prompts: McpPromptDescriptor[] = [];

    registerInotesMcpCapabilities(
      {
        registerResource: (resource) => resources.push(resource),
        registerTool: (tool) => tools.push(tool),
        registerPrompt: (prompt) => prompts.push(prompt),
      },
      { registry }
    );

    expect(resources.map((r) => r.uri)).toContain(
      MCP_RESOURCE_URIS.blocksRegistry
    );
    expect(tools.map((t) => t.name)).toEqual(
      expect.arrayContaining([
        MCP_TOOL_NAMES.listBlocks,
        MCP_TOOL_NAMES.createNote,
        MCP_TOOL_NAMES.appendBlocks,
      ])
    );
    expect(prompts.map((p) => p.name)).toEqual(
      expect.arrayContaining([
        MCP_PROMPT_NAMES.formatRawNotes,
        MCP_PROMPT_NAMES.explainWithDiagram,
      ])
    );

    const readWriteTools = tools.filter((t) => !t.annotations.readOnlyHint);
    expect(readWriteTools.every((t) => t.requiresAuth)).toBe(true);

    const blocksResource = resources.find(
      (r) => r.uri === MCP_RESOURCE_URIS.blocksRegistry
    );
    const catalogJson = await blocksResource?.read?.();
    const parsedCatalog = JSON.parse(catalogJson ?? "[]");
    expect(parsedCatalog).toHaveLength(1);
    expect(parsedCatalog[0].type).toBe("paragraph");
  });
});
