import { afterEach, describe, expect, it, vi } from "vitest";
import { MCP_TOOL_CATALOG } from "@/mcp";
import {
  OWNER,
  createToolHarness,
  resultJson,
  resultText,
} from "./mcp-tool-harness";

afterEach(() => vi.unstubAllEnvs());

function folderRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "series",
    owner_id: OWNER,
    parent_id: null,
    slug: "series",
    title: "Series",
    description: null,
    position: 0,
    status: "draft",
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    ...overrides,
  };
}

describe("MCP read tools", () => {
  it("lists tools with input schemas", async () => {
    const harness = createToolHarness();
    const body = await harness.rpc("tools/list", {});
    const names: string[] = body.result.tools.map(
      (tool: { name: string }) => tool.name
    );
    expect(names).toEqual(
      expect.arrayContaining(["list_blocks", "get_block_definition", "list_folders"])
    );
    const definition = body.result.tools.find(
      (tool: { name: string }) => tool.name === "get_block_definition"
    );
    expect(definition.inputSchema.properties.type.type).toBe("string");
    expect(definition.inputSchema.required).toContain("type");
    expect(MCP_TOOL_CATALOG.map((tool) => tool.name)).toEqual(
      expect.arrayContaining(names)
    );
  });

  it("list_blocks returns the AI catalog without touching the database", async () => {
    const harness = createToolHarness();
    const result = await harness.callTool("list_blocks", {});
    const catalog = resultJson(result) as { type: string }[];
    expect(catalog.map((entry) => entry.type)).toContain("paragraph");
    expect(harness.requests).toHaveLength(0);
  });

  it("get_block_definition returns one entry and notFound for unknown types", async () => {
    const harness = createToolHarness();
    const found = await harness.callTool("get_block_definition", {
      type: "heading",
    });
    expect((resultJson(found) as { type: string }).type).toBe("heading");

    const missing = await harness.callTool("get_block_definition", {
      type: "nope",
    });
    expect(missing.isError).toBe(true);
    expect(resultText(missing)).toBe("notFound");
  });

  it("list_folders scopes by owner_id and includes drafts", async () => {
    const harness = createToolHarness({
      responses: [
        {
          body: [
            folderRow(),
            folderRow({ id: "ch", slug: "ch", parent_id: "series" }),
          ],
        },
      ],
    });
    const result = await harness.callTool("list_folders", {});
    const roots = resultJson(result) as {
      slug: string;
      status: string;
      children: { slug: string }[];
    }[];
    expect(roots).toHaveLength(1);
    expect(roots[0].status).toBe("draft");
    expect(roots[0].children[0].slug).toBe("ch");
    expect(harness.requests[0].searchParams.get("owner_id")).toBe(`eq.${OWNER}`);
    expect(harness.requests[0].searchParams.get("status")).toBeNull();
  });

  it("fails closed with zero fetches when the owner context is missing", async () => {
    const harness = createToolHarness({ owner: false });
    const result = await harness.callTool("list_folders", {});
    expect(result.isError).toBe(true);
    expect(resultText(result)).toBe("unavailable");
    expect(harness.requests).toHaveLength(0);
  });

  it("hides upstream error details behind a generic failed code", async () => {
    const harness = createToolHarness({
      responses: [{ status: 500, body: { message: "secret-db-detail" } }],
    });
    const result = await harness.callTool("list_folders", {});
    expect(result.isError).toBe(true);
    expect(resultText(result)).toBe("failed");
    expect(JSON.stringify(result)).not.toContain("secret-db-detail");
  });
});
