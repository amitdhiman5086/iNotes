import { afterEach, describe, expect, it, vi } from "vitest";
import {
  NOTE_ID,
  OWNER,
  createToolHarness,
  resultJson,
  resultText,
} from "./mcp-tool-harness";

afterEach(() => vi.unstubAllEnvs());

const UPDATED_AT = "2026-12-01T10:00:00.123456+00:00";

function para(id: string, text: string) {
  return { id, type: "paragraph", props: { text: [{ text }] } };
}

function noteRow(blocks: unknown) {
  return { id: NOTE_ID, blocks, updated_at: UPDATED_AT };
}

function expectGuardedPatch(call: {
  method: string;
  url: URL;
}) {
  expect(call.method).toBe("PATCH");
  expect(call.url.searchParams.get("id")).toBe(`eq.${NOTE_ID}`);
  expect(call.url.searchParams.get("owner_id")).toBe(`eq.${OWNER}`);
  expect(call.url.searchParams.get("updated_at")).toBe(`eq.${UPDATED_AT}`);
}

describe("append_blocks tool", () => {
  it("scopes the read, keeps existing blocks and appends new ones", async () => {
    const harness = createToolHarness({
      responses: [
        { body: [noteRow([para("a", "one")])] },
        { body: [{ id: NOTE_ID }] },
      ],
    });
    const result = await harness.callTool("append_blocks", {
      noteId: NOTE_ID,
      blocks: [para("b", "two")],
    });

    expect(resultJson(result)).toEqual({ id: NOTE_ID, blockCount: 2 });
    expect(harness.calls[0].url.searchParams.get("id")).toBe(`eq.${NOTE_ID}`);
    expect(harness.calls[0].url.searchParams.get("owner_id")).toBe(`eq.${OWNER}`);
    expectGuardedPatch(harness.calls[1]);
    expect(harness.calls[1].body).toEqual({
      blocks: [
        para("a", "one"),
        { ...para("b", "two"), meta: { author: "ai" } },
      ],
    });
    expect(harness.revalidate).toHaveBeenCalledTimes(1);
  });

  it("rejects an id that already exists in the stored tree", async () => {
    const harness = createToolHarness({
      responses: [{ body: [noteRow([para("a", "one")])] }],
    });
    const result = await harness.callTool("append_blocks", {
      noteId: NOTE_ID,
      blocks: [para("a", "dup")],
    });
    expect(resultText(result)).toBe("invalid");
    expect(harness.calls).toHaveLength(1);
  });

  it("rejects unregistered blocks without writing", async () => {
    const harness = createToolHarness({ responses: [{ body: [noteRow([])] }] });
    const result = await harness.callTool("append_blocks", {
      noteId: NOTE_ID,
      blocks: [{ id: "x", type: "mystery", props: {} }],
    });
    expect(resultText(result)).toBe("invalid");
    expect(harness.calls.map((call) => call.method)).toEqual(["GET"]);
  });

  it("reports notFound, corrupt stored blocks and conflicts", async () => {
    const missing = createToolHarness({ responses: [{ body: [] }] });
    expect(
      resultText(
        await missing.callTool("append_blocks", {
          noteId: NOTE_ID,
          blocks: [para("b", "x")],
        })
      )
    ).toBe("notFound");

    const corrupt = createToolHarness({
      responses: [{ body: [noteRow([{ nope: true }])] }],
    });
    expect(
      resultText(
        await corrupt.callTool("append_blocks", {
          noteId: NOTE_ID,
          blocks: [para("b", "x")],
        })
      )
    ).toBe("invalid");
    expect(corrupt.calls).toHaveLength(1);

    const conflict = createToolHarness({
      responses: [{ body: [noteRow([])] }, { body: [] }],
    });
    const result = await conflict.callTool("append_blocks", {
      noteId: NOTE_ID,
      blocks: [para("b", "x")],
    });
    expect(resultText(result)).toBe("conflict");
    expect(conflict.revalidate).not.toHaveBeenCalled();
  });

  it("fails closed without an owner context", async () => {
    const harness = createToolHarness({ owner: false });
    const result = await harness.callTool("append_blocks", {
      noteId: NOTE_ID,
      blocks: [para("b", "x")],
    });
    expect(resultText(result)).toBe("unavailable");
    expect(harness.requests).toHaveLength(0);
  });
});

describe("update_block tool", () => {
  it("replaces props, merges meta and keeps id, type and position", async () => {
    const harness = createToolHarness({
      responses: [
        {
          body: [
            noteRow([
              para("a", "one"),
              { ...para("b", "two"), meta: { author: "human", collapsed: true } },
            ]),
          ],
        },
        { body: [{ id: NOTE_ID }] },
      ],
    });
    const result = await harness.callTool("update_block", {
      noteId: NOTE_ID,
      blockId: "b",
      props: { text: [{ text: "fixed" }] },
      meta: { author: "ai" },
    });

    expect(resultJson(result)).toEqual({ id: NOTE_ID, blockId: "b" });
    expectGuardedPatch(harness.calls[1]);
    expect(harness.calls[1].body).toEqual({
      blocks: [
        para("a", "one"),
        {
          ...para("b", "fixed"),
          meta: { author: "ai", collapsed: true },
        },
      ],
    });
  });

  it("updates a nested block in place and keeps the tree", async () => {
    const child = para("child", "inner");
    const harness = createToolHarness({
      responses: [
        { body: [noteRow([{ id: "box", type: "callout", props: {}, children: [child] }])] },
        { body: [{ id: NOTE_ID }] },
      ],
    });
    await harness.callTool("update_block", {
      noteId: NOTE_ID,
      blockId: "child",
      props: { text: [{ text: "changed" }] },
    });
    const body = harness.calls[1].body as { blocks: { children?: unknown[] }[] };
    expect(body.blocks[0]).toMatchObject({ id: "box", type: "callout" });
    expect(body.blocks[0].children).toEqual([para("child", "changed")]);
  });

  it("rejects props that fail the registry without patching", async () => {
    const harness = createToolHarness({
      responses: [{ body: [noteRow([para("a", "one")])] }],
    });
    const result = await harness.callTool("update_block", {
      noteId: NOTE_ID,
      blockId: "a",
      props: { text: "plain" },
    });
    expect(resultText(result)).toBe("invalid");
    expect(harness.calls.map((call) => call.method)).toEqual(["GET"]);
  });

  it("requires props or meta and reports a missing block", async () => {
    const empty = createToolHarness();
    const none = await empty.callTool("update_block", {
      noteId: NOTE_ID,
      blockId: "a",
    });
    expect(none.isError).toBe(true);
    expect(empty.requests).toHaveLength(0);

    const harness = createToolHarness({
      responses: [{ body: [noteRow([para("a", "one")])] }],
    });
    const missing = await harness.callTool("update_block", {
      noteId: NOTE_ID,
      blockId: "zzz",
      meta: { author: "ai" },
    });
    expect(resultText(missing)).toBe("notFound");
  });

  it("returns conflict when the guarded patch matches no row", async () => {
    const harness = createToolHarness({
      responses: [{ body: [noteRow([para("a", "one")]) ] }, { body: [] }],
    });
    const result = await harness.callTool("update_block", {
      noteId: NOTE_ID,
      blockId: "a",
      meta: { author: "ai" },
    });
    expect(resultText(result)).toBe("conflict");
  });
});

describe("reorder_blocks tool", () => {
  const stored = [para("a", "1"), para("b", "2"), para("c", "3")];

  it("reorders the top level with the guarded patch", async () => {
    const harness = createToolHarness({
      responses: [{ body: [noteRow(stored)] }, { body: [{ id: NOTE_ID }] }],
    });
    const result = await harness.callTool("reorder_blocks", {
      noteId: NOTE_ID,
      blockIds: ["c", "a", "b"],
    });
    expect(resultJson(result)).toEqual({ id: NOTE_ID, blockCount: 3 });
    expectGuardedPatch(harness.calls[1]);
    expect(
      (harness.calls[1].body as { blocks: { id: string }[] }).blocks.map(
        (block) => block.id
      )
    ).toEqual(["c", "a", "b"]);
    expect(harness.revalidate).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["missing id", ["a", "b"]],
    ["extra id", ["a", "b", "c", "d"]],
    ["duplicate id", ["a", "a", "b"]],
    ["unknown id", ["a", "b", "z"]],
  ])("rejects a non-permutation (%s) without patching", async (_label, ids) => {
    const harness = createToolHarness({ responses: [{ body: [noteRow(stored)] }] });
    const result = await harness.callTool("reorder_blocks", {
      noteId: NOTE_ID,
      blockIds: ids,
    });
    expect(resultText(result)).toBe("invalid");
    expect(harness.calls.map((call) => call.method)).toEqual(["GET"]);
  });
});

describe("write input hardening", () => {
  it("forces author ai when update_block receives author human", async () => {
    const harness = createToolHarness({
      responses: [
        { body: [noteRow([para("a", "one")])] },
        { body: [{ id: NOTE_ID }] },
      ],
    });
    await harness.callTool("update_block", {
      noteId: NOTE_ID,
      blockId: "a",
      meta: { author: "human" },
    });
    expect(harness.calls[1].body).toEqual({
      blocks: [{ ...para("a", "one"), meta: { author: "ai" } }],
    });
  });

  it("forces author ai on appended blocks that claim human", async () => {
    const harness = createToolHarness({
      responses: [{ body: [noteRow([])] }, { body: [{ id: NOTE_ID }] }],
    });
    await harness.callTool("append_blocks", {
      noteId: NOTE_ID,
      blocks: [{ ...para("a", "one"), meta: { author: "human" } }],
    });
    expect(harness.calls[1].body).toEqual({
      blocks: [{ ...para("a", "one"), meta: { author: "ai" } }],
    });
  });

  it.each([
    ["long id", { ...para("x".repeat(101), "a") }],
    ["unknown meta key", { ...para("a", "a"), meta: { extra: 1 } }],
    [
      "too many tags",
      { ...para("a", "a"), meta: { tags: Array.from({ length: 13 }, (_, i) => `t${i}`) } },
    ],
    ["long tag", { ...para("a", "a"), meta: { tags: ["t".repeat(41)] } }],
  ])("rejects append_blocks with %s", async (_label, block) => {
    const harness = createToolHarness({ responses: [{ body: [noteRow([])] }] });
    const result = await harness.callTool("append_blocks", {
      noteId: NOTE_ID,
      blocks: [block],
    });
    expect(harness.calls.filter((call) => call.method === "PATCH")).toHaveLength(0);
    expect(result.isError).toBe(true);
  });

  it("rejects reorder when stored top-level ids repeat", async () => {
    const harness = createToolHarness({
      responses: [{ body: [noteRow([para("a", "1"), para("a", "2"), para("b", "3")])] }],
    });
    const result = await harness.callTool("reorder_blocks", {
      noteId: NOTE_ID,
      blockIds: ["b", "a"],
    });
    expect(resultText(result)).toBe("invalid");
    expect(harness.calls.map((call) => call.method)).toEqual(["GET"]);
  });
});
