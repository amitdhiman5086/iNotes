import { describe, expect, it } from "vitest";
import {
  blockInstanceSchema,
  blocksSchema,
  parseStoredBlocks,
} from "@/blocks/schema";

const minimal = { id: "b1", type: "paragraph", props: {} };

describe("blockInstanceSchema", () => {
  it("accepts a minimal block and meta with extra keys", () => {
    expect(blockInstanceSchema.safeParse(minimal).success).toBe(true);
    expect(
      blockInstanceSchema.safeParse({
        ...minimal,
        meta: { author: "ai", collapsed: true, tags: ["a"], custom: 1 },
      }).success,
    ).toBe(true);
  });

  it("rejects invalid meta and props", () => {
    expect(
      blockInstanceSchema.safeParse({ ...minimal, meta: { author: "bot" } })
        .success,
    ).toBe(false);
    expect(
      blockInstanceSchema.safeParse({ ...minimal, props: "x" }).success,
    ).toBe(false);
  });

  it("rejects missing or empty id/type and missing props", () => {
    expect(
      blockInstanceSchema.safeParse({ type: "p", props: {} }).success,
    ).toBe(false);
    expect(blockInstanceSchema.safeParse({ ...minimal, id: "" }).success).toBe(
      false,
    );
    expect(
      blockInstanceSchema.safeParse({ ...minimal, type: "" }).success,
    ).toBe(false);
    expect(blockInstanceSchema.safeParse({ id: "b1", type: "p" }).success).toBe(
      false,
    );
  });

  it("rejects version and unknown top-level keys", () => {
    expect(
      blockInstanceSchema.safeParse({ ...minimal, version: 1 }).success,
    ).toBe(false);
    expect(
      blockInstanceSchema.safeParse({ ...minimal, extra: true }).success,
    ).toBe(false);
  });

  it("validates children recursively", () => {
    const nested = {
      ...minimal,
      children: [
        { ...minimal, id: "b2", children: [{ ...minimal, id: "b3" }] },
      ],
    };
    expect(blockInstanceSchema.safeParse(nested).success).toBe(true);
    expect(
      blockInstanceSchema.safeParse({
        ...minimal,
        children: [{ ...minimal, id: "b2", version: 1 }],
      }).success,
    ).toBe(false);
    expect(
      blockInstanceSchema.safeParse({
        ...minimal,
        children: [{ id: "b2", type: "p" }],
      }).success,
    ).toBe(false);
  });

  it("accepts unknown block types", () => {
    expect(
      blockInstanceSchema.safeParse({ ...minimal, type: "future_block" })
        .success,
    ).toBe(true);
  });
});

describe("blocksSchema", () => {
  it("accepts arrays and rejects non-arrays", () => {
    expect(blocksSchema.safeParse([]).success).toBe(true);
    expect(blocksSchema.safeParse({}).success).toBe(false);
  });

  it("keeps only envelope keys", () => {
    const full = {
      ...minimal,
      children: [{ ...minimal, id: "b2" }],
      meta: { author: "human" },
    };
    const parsed = blocksSchema.parse([full]);
    expect(Object.keys(parsed[0]).sort()).toEqual([
      "children",
      "id",
      "meta",
      "props",
      "type",
    ]);
  });
});

describe("parseStoredBlocks", () => {
  it("returns [] for null/object/string", () => {
    expect(parseStoredBlocks(null)).toEqual([]);
    expect(parseStoredBlocks({ id: "b1" })).toEqual([]);
    expect(parseStoredBlocks("[]")).toEqual([]);
  });

  it("drops malformed elements, keeps unknown types", () => {
    const unknown = { id: "b2", type: "future_block", props: { a: 1 } };
    expect(
      parseStoredBlocks([minimal, { id: "", type: "x", props: {} }, 7, unknown]),
    ).toEqual([minimal, unknown]);
  });
});

describe("public read schema stays permissive", () => {
  it("accepts long ids and extra meta keys when reading", async () => {
    const { blockInstanceSchema } = await import("@/blocks");
    const parsed = blockInstanceSchema.safeParse({
      id: "x".repeat(300),
      type: "paragraph",
      props: {},
      meta: { extra: 1, tags: Array.from({ length: 30 }, () => "t") },
    });
    expect(parsed.success).toBe(true);
  });
});
