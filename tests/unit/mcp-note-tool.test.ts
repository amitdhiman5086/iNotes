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

const paragraph = {
  id: "p1",
  type: "paragraph",
  props: { text: [{ text: "Packets hop between routers." }] },
};

describe("create_note tool", () => {
  it("lists a serializable recursive blocks schema", async () => {
    const harness = createToolHarness();
    const body = await harness.rpc("tools/list", {});
    const tool = body.result.tools.find(
      (candidate: { name: string }) => candidate.name === "create_note"
    );
    expect(tool.inputSchema.properties.blocks.type).toBe("array");
    expect(tool.inputSchema.required).toEqual(
      expect.arrayContaining(["title", "blocks"])
    );
  });

  it("inserts an always-draft note with owner_id and validated blocks", async () => {
    const harness = createToolHarness({
      responses: [{ status: 201, body: [{ id: NOTE_ID }] }],
    });
    const result = await harness.callTool("create_note", {
      title: "How DNS Works",
      blocks: [paragraph],
    });

    expect(resultJson(result)).toEqual({ id: NOTE_ID, slug: "how-dns-works" });
    expect(harness.calls).toHaveLength(1);
    expect(harness.calls[0].method).toBe("POST");
    expect(harness.calls[0].body).toEqual({
      owner_id: OWNER,
      title: "How DNS Works",
      slug: "how-dns-works",
      topic: "General",
      tags: [],
      folder_id: null,
      position: 0,
      blocks: [{ ...paragraph, meta: { author: "ai" } }],
      status: "draft",
    });
    expect(harness.revalidate).toHaveBeenCalledTimes(1);
  });

  it("rejects unknown block types and bad props with zero fetches", async () => {
    const harness = createToolHarness();
    const unknown = await harness.callTool("create_note", {
      title: "T",
      blocks: [{ id: "a", type: "mystery", props: {} }],
    });
    const badProps = await harness.callTool("create_note", {
      title: "T",
      blocks: [{ id: "a", type: "paragraph", props: { text: "plain" } }],
    });
    expect(resultText(unknown)).toBe("invalid");
    expect(resultText(badProps)).toBe("invalid");
    expect(harness.requests).toHaveLength(0);
    expect(harness.revalidate).not.toHaveBeenCalled();
  });

  it("rejects a folder the owner does not have", async () => {
    const harness = createToolHarness({ responses: [{ body: [] }] });
    const result = await harness.callTool("create_note", {
      title: "T",
      folderId: FOLDER_ID,
      blocks: [paragraph],
    });
    expect(resultText(result)).toBe("invalid");
    expect(harness.calls.map((call) => call.method)).toEqual(["GET"]);
  });

  it("passes the folder, topic, tags and explicit slug through", async () => {
    const harness = createToolHarness({
      responses: [
        { body: [{ id: FOLDER_ID }] },
        { status: 201, body: [{ id: NOTE_ID }] },
      ],
    });
    await harness.callTool("create_note", {
      title: "T",
      slug: "custom",
      folderId: FOLDER_ID,
      topic: "Networking",
      tags: ["dns"],
      position: 2,
      blocks: [],
    });
    expect(harness.calls[1].body).toMatchObject({
      slug: "custom",
      folder_id: FOLDER_ID,
      topic: "Networking",
      tags: ["dns"],
      position: 2,
      blocks: [],
      status: "draft",
    });
  });

  it("maps a slug collision and fails closed without an owner", async () => {
    const taken = createToolHarness({
      responses: [{ status: 409, body: { code: "23505", message: "dup" } }],
    });
    expect(
      resultText(
        await taken.callTool("create_note", { title: "T", blocks: [] })
      )
    ).toBe("slugTaken");
    expect(taken.revalidate).not.toHaveBeenCalled();

    const closed = createToolHarness({ owner: false });
    expect(
      resultText(
        await closed.callTool("create_note", { title: "T", blocks: [] })
      )
    ).toBe("unavailable");
    expect(closed.requests).toHaveLength(0);
  });
});
