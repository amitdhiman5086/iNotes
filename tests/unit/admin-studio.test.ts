import { describe, expect, it } from "vitest";
import { blockRegistry, validateBlocksForWrite } from "@/blocks";

const heading = (id: string, author?: "human" | "ai") => ({
  id,
  type: "heading",
  props: { level: 2, text: "Title" },
  ...(author ? { meta: { author } } : {}),
});

describe("validateBlocksForWrite owner mode", () => {
  it("keeps an existing ai author", () => {
    const result = validateBlocksForWrite(
      blockRegistry,
      [heading("a", "ai")],
      new Set(),
      "owner"
    );
    expect(result.ok && result.blocks[0].meta?.author).toBe("ai");
  });

  it("defaults a missing author to human", () => {
    const result = validateBlocksForWrite(
      blockRegistry,
      [heading("a")],
      new Set(),
      "owner"
    );
    expect(result.ok && result.blocks[0].meta?.author).toBe("human");
  });

  it("still rejects invalid props and duplicate ids", () => {
    const bad = { id: "b", type: "heading", props: { level: 9 } };
    expect(
      validateBlocksForWrite(blockRegistry, [bad], new Set(), "owner")
    ).toMatchObject({ ok: false, error: "invalidProps" });
    expect(
      validateBlocksForWrite(
        blockRegistry,
        [heading("a"), heading("a")],
        new Set(),
        "owner"
      )
    ).toMatchObject({ ok: false, error: "duplicateId" });
  });

  it("default mode still stamps ai", () => {
    const result = validateBlocksForWrite(blockRegistry, [heading("a", "human")]);
    expect(result.ok && result.blocks[0].meta?.author).toBe("ai");
  });
});
