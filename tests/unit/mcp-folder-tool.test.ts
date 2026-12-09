import { afterEach, describe, expect, it, vi } from "vitest";
import {
  FOLDER_ID,
  NOTE_ID,
  OWNER,
  createToolHarness,
  resultJson,
  resultText,
} from "./mcp-tool-harness";

afterEach(() => vi.unstubAllEnvs());

describe("create_folder tool", () => {
  it("inserts a draft folder owned by MCP_OWNER_ID and revalidates once", async () => {
    const harness = createToolHarness({
      responses: [{ status: 201, body: [{ id: NOTE_ID }] }],
    });
    const result = await harness.callTool("create_folder", {
      title: "Networking Basics",
    });

    expect(result.isError).toBeUndefined();
    expect(resultJson(result)).toEqual({
      id: NOTE_ID,
      slug: "networking-basics",
    });
    expect(harness.calls).toHaveLength(1);
    expect(harness.calls[0].method).toBe("POST");
    expect(harness.calls[0].body).toEqual({
      owner_id: OWNER,
      title: "Networking Basics",
      slug: "networking-basics",
      parent_id: null,
      position: 0,
      status: "draft",
    });
    expect(harness.revalidate).toHaveBeenCalledTimes(1);
  });

  it("maps published to status and honours an explicit slug", async () => {
    const harness = createToolHarness({
      responses: [
        { body: [{ id: FOLDER_ID }] },
        { status: 201, body: [{ id: NOTE_ID }] },
      ],
    });
    await harness.callTool("create_folder", {
      title: "Chapter",
      slug: "ch-1",
      parentId: FOLDER_ID,
      position: 3,
      published: true,
    });
    expect(harness.calls[0].method).toBe("GET");
    expect(harness.calls[0].url.searchParams.get("id")).toBe(`eq.${FOLDER_ID}`);
    expect(harness.calls[0].url.searchParams.get("owner_id")).toBe(`eq.${OWNER}`);
    expect(harness.calls[1].body).toMatchObject({
      owner_id: OWNER,
      slug: "ch-1",
      parent_id: FOLDER_ID,
      position: 3,
      status: "published",
    });
  });

  it("rejects a missing or foreign parent after only the lookup", async () => {
    const harness = createToolHarness({ responses: [{ body: [] }] });
    const result = await harness.callTool("create_folder", {
      title: "Orphan",
      parentId: FOLDER_ID,
    });
    expect(result.isError).toBe(true);
    expect(resultText(result)).toBe("invalid");
    expect(harness.calls.map((call) => call.method)).toEqual(["GET"]);
    expect(harness.revalidate).not.toHaveBeenCalled();
  });

  it("maps a unique violation to slugTaken without revalidating", async () => {
    const harness = createToolHarness({
      responses: [{ status: 409, body: { code: "23505", message: "dup" } }],
    });
    const result = await harness.callTool("create_folder", { title: "Dup" });
    expect(resultText(result)).toBe("slugTaken");
    expect(harness.revalidate).not.toHaveBeenCalled();
  });

  it("rejects an invalid slug and an unslugifiable title with no fetch", async () => {
    const harness = createToolHarness();
    const badSlug = await harness.callTool("create_folder", {
      title: "Ok",
      slug: "Not A Slug",
    });
    const badTitle = await harness.callTool("create_folder", { title: "!!!" });
    expect(resultText(badSlug)).toBe("invalid");
    expect(resultText(badTitle)).toBe("invalid");
    expect(harness.requests).toHaveLength(0);
  });

  it("fails closed without an owner context", async () => {
    const harness = createToolHarness({ owner: false });
    const result = await harness.callTool("create_folder", { title: "Any" });
    expect(resultText(result)).toBe("unavailable");
    expect(harness.requests).toHaveLength(0);
    expect(harness.revalidate).not.toHaveBeenCalled();
  });
});
