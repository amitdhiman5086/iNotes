import { describe, expect, it } from "vitest";
import {
  blockRegistry,
  createBlockRegistry,
  defineBlock,
  validateBlocksForWrite,
  type BlockInstance,
} from "@/blocks";
import { NOTE_LIMITS } from "@/config/constants";

function paragraph(id: string, text = "hello"): BlockInstance {
  return { id, type: "paragraph", props: { text: [{ text }] } };
}

function containerRegistry() {
  const guard = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null;
  const base = {
    category: "text" as const,
    validateProps: guard,
    render: () => null,
    toPlainText: () => "",
  };
  const ai = {
    description: "d",
    whenToUse: "w",
    propSchema: {},
    examples: [],
  };
  return createBlockRegistry([
    defineBlock({
      ...base,
      type: "box",
      label: "Box",
      supportsChildren: true,
      ai: { ...ai, allowedInAi: true },
    }),
    defineBlock({
      ...base,
      type: "leaf",
      label: "Leaf",
      ai: { ...ai, allowedInAi: true },
    }),
    defineBlock({
      ...base,
      type: "internal",
      label: "Internal",
      ai: { ...ai, allowedInAi: false },
    }),
  ]);
}

describe("validateBlocksForWrite", () => {
  it("accepts a valid real-registry paragraph", () => {
    const result = validateBlocksForWrite(blockRegistry, [paragraph("a")]);
    expect(result).toEqual({
      ok: true,
      blocks: [{ ...paragraph("a"), meta: { author: "ai" } }],
    });
  });

  it("rejects an invalid envelope", () => {
    const result = validateBlocksForWrite(blockRegistry, [{ type: "x" }]);
    expect(result).toEqual({ ok: false, error: "envelope", path: "" });
  });

  it("rejects unknown types", () => {
    const result = validateBlocksForWrite(blockRegistry, [
      { id: "a", type: "nope", props: {} },
    ]);
    expect(result).toEqual({ ok: false, error: "unknownType", path: "[0]" });
  });

  it("rejects types that are not allowed in AI writes", () => {
    const result = validateBlocksForWrite(containerRegistry(), [
      { id: "a", type: "internal", props: {} },
    ]);
    expect(result).toMatchObject({ ok: false, error: "notAllowed" });
  });

  it("rejects props that fail the block validator", () => {
    const result = validateBlocksForWrite(blockRegistry, [
      { id: "a", type: "paragraph", props: { text: 3 } },
    ]);
    expect(result).toEqual({ ok: false, error: "invalidProps", path: "[0]" });
  });

  it("rejects children on a type that does not support them", () => {
    const result = validateBlocksForWrite(containerRegistry(), [
      { id: "a", type: "leaf", props: {}, children: [] },
    ]);
    expect(result).toEqual({
      ok: false,
      error: "childrenNotSupported",
      path: "[0]",
    });
  });

  it("validates nested children and reports their path", () => {
    const registry = containerRegistry();
    const ok = validateBlocksForWrite(registry, [
      {
        id: "a",
        type: "box",
        props: {},
        children: [{ id: "b", type: "leaf", props: {} }],
      },
    ]);
    expect(ok.ok).toBe(true);

    const bad = validateBlocksForWrite(registry, [
      {
        id: "a",
        type: "box",
        props: {},
        children: [{ id: "b", type: "ghost", props: {} }],
      },
    ]);
    expect(bad).toEqual({
      ok: false,
      error: "unknownType",
      path: "[0].children[0]",
    });
  });

  it("rejects duplicate ids within the input and against existing ids", () => {
    expect(
      validateBlocksForWrite(blockRegistry, [paragraph("a"), paragraph("a")])
    ).toEqual({ ok: false, error: "duplicateId", path: "[1]" });
    expect(
      validateBlocksForWrite(blockRegistry, [paragraph("a")], new Set(["a"]))
    ).toEqual({ ok: false, error: "duplicateId", path: "[0]" });
  });

  it("rejects more blocks than the cap", () => {
    const blocks = Array.from({ length: NOTE_LIMITS.blocksMax + 1 }, (_, i) =>
      paragraph(`b${i}`)
    );
    expect(validateBlocksForWrite(blockRegistry, blocks)).toMatchObject({
      ok: false,
      error: "tooMany",
    });
    expect(
      validateBlocksForWrite(blockRegistry, blocks.slice(0, 2), new Set(
        Array.from({ length: NOTE_LIMITS.blocksMax - 1 }, (_, i) => `e${i}`)
      ))
    ).toMatchObject({ ok: false, error: "tooMany" });
  });
});
