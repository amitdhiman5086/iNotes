import { afterEach, describe, expect, it, vi } from "vitest";
import { MCP_TOOL_CATALOG } from "@/mcp";
import {
  NOTE_ID,
  OWNER,
  createToolHarness,
  resultJson,
  resultText,
} from "./mcp-tool-harness";

afterEach(() => vi.unstubAllEnvs());

describe("publish_note tool", () => {
  it("publishes with published_at, filtered by id and owner_id", async () => {
    const harness = createToolHarness({ responses: [{ body: [{ id: NOTE_ID }] }] });
    const result = await harness.callTool("publish_note", {
      noteId: NOTE_ID,
      published: true,
    });
    expect(resultJson(result)).toEqual({ id: NOTE_ID, published: true });
    expect(harness.calls[0].method).toBe("PATCH");
    expect(harness.calls[0].url.searchParams.get("id")).toBe(`eq.${NOTE_ID}`);
    expect(harness.calls[0].url.searchParams.get("owner_id")).toBe(`eq.${OWNER}`);
    expect(harness.calls[0].body).toMatchObject({ status: "published" });
    expect(harness.calls[0].body).toHaveProperty("published_at");
    expect(harness.revalidate).toHaveBeenCalledTimes(1);
  });

  it("unpublishes by sending draft only", async () => {
    const harness = createToolHarness({ responses: [{ body: [{ id: NOTE_ID }] }] });
    await harness.callTool("publish_note", { noteId: NOTE_ID, published: false });
    expect(harness.calls[0].body).toEqual({ status: "draft" });
  });

  it("returns notFound when no row matches and does not revalidate", async () => {
    const harness = createToolHarness({ responses: [{ body: [] }] });
    const result = await harness.callTool("publish_note", {
      noteId: NOTE_ID,
      published: true,
    });
    expect(resultText(result)).toBe("notFound");
    expect(harness.revalidate).not.toHaveBeenCalled();
  });

  it("rejects a non-uuid id and fails closed without an owner", async () => {
    const harness = createToolHarness({ owner: false });
    const bad = await harness.callTool("publish_note", {
      noteId: "nope",
      published: true,
    });
    expect(bad.isError).toBe(true);
    const closed = await harness.callTool("publish_note", {
      noteId: NOTE_ID,
      published: true,
    });
    expect(resultText(closed)).toBe("unavailable");
    expect(harness.requests).toHaveLength(0);
  });
});

describe("MCP tool surface", () => {
  it("exposes exactly the catalog tools with matching annotations", async () => {
    const harness = createToolHarness();
    const body = await harness.rpc("tools/list", {});
    const tools: {
      name: string;
      annotations: { readOnlyHint: boolean };
    }[] = body.result.tools;

    expect(tools.map((tool) => tool.name).sort()).toEqual(
      MCP_TOOL_CATALOG.map((tool) => tool.name).sort()
    );
    expect(tools).toHaveLength(9);
    for (const descriptor of MCP_TOOL_CATALOG) {
      const listed = tools.find((tool) => tool.name === descriptor.name);
      expect(listed?.annotations.readOnlyHint).toBe(
        descriptor.annotations.readOnlyHint
      );
    }
    const writes = tools.filter((tool) =>
      [
        "create_folder",
        "create_note",
        "append_blocks",
        "update_block",
        "reorder_blocks",
        "publish_note",
      ].includes(tool.name)
    );
    expect(writes.every((tool) => tool.annotations.readOnlyHint === false)).toBe(
      true
    );
  });
});
