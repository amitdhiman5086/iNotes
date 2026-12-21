import { describe, expect, it } from "vitest";
import type { BlockInstance } from "@/blocks/types";
import { buildSeriesIndex } from "@/features/folders/series";
import type { FolderTreeNode } from "@/features/folders/types";
import {
  getContinueSlug,
  getOpenedShare,
  parseOpened,
  recordOpened,
} from "@/features/notes/opened";
import { getNoteThumbnail } from "@/features/notes/thumbnail";
import type { NoteSummary } from "@/features/notes/types";

function folder(id: string, children: FolderTreeNode[] = []): FolderTreeNode {
  return {
    id,
    ownerId: "o",
    parentId: null,
    slug: id,
    title: id,
    description: null,
    position: 0,
    status: "published",
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z",
    children,
  };
}

function note(slug: string, folderId: string | null): NoteSummary {
  return {
    id: slug,
    ownerId: "o",
    folderId,
    slug,
    title: slug,
    topic: "T",
    tags: [],
    status: "published",
    position: 0,
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z",
    publishedAt: "2026-12-01T00:00:00Z",
  };
}

function block(type: string, props: Record<string, unknown>): BlockInstance {
  return { id: `b_${type}`, type, props };
}

describe("buildSeriesIndex", () => {
  const series = [folder("a", [folder("a1")]), folder("b")];
  const notes = [note("n1", "a"), note("n2", "a1"), note("n3", "b"), note("n4", null)];

  it("counts notes directly in a series and in its chapters", () => {
    const { summaries } = buildSeriesIndex(series, notes);
    expect(summaries.map((s) => [s.id, s.noteCount])).toEqual([
      ["a", 2],
      ["b", 1],
    ]);
    expect(summaries[0].noteSlugs).toEqual(["n1", "n2"]);
  });

  it("reports zero notes for an empty series and maps chapters to their series", () => {
    const { summaries, byFolderId } = buildSeriesIndex([folder("c")], []);
    expect(summaries[0].noteCount).toBe(0);
    expect(buildSeriesIndex(series, notes).byFolderId.get("a1")?.id).toBe("a");
    expect(byFolderId.get("c")?.tone).toBe(0);
  });
});

describe("getNoteThumbnail", () => {
  it("picks the first arrow_flow or sketch block and caps the node count", () => {
    const nodes = Array.from({ length: 9 }, (_, i) => ({ label: `n${i}` }));
    const thumbnail = getNoteThumbnail([
      block("paragraph", { text: "hi" }),
      block("sketch", { nodes }),
      block("arrow_flow", { nodes: [{ label: "a" }, { label: "b" }] }),
    ]);
    expect(thumbnail).toEqual({ kind: "sketch", count: 4 });
  });

  it("returns null when no diagram block exists", () => {
    expect(getNoteThumbnail([block("paragraph", { text: "hi" })])).toBeNull();
  });
});

describe("opened notes", () => {
  it("parses defensively", () => {
    expect(parseOpened(null)).toEqual([]);
    expect(parseOpened("not json")).toEqual([]);
    expect(parseOpened('{"a":1}')).toEqual([]);
    expect(parseOpened('["a",1,"b"]')).toEqual(["a", "b"]);
  });

  it("moves a re-opened slug to the end and continues from it", () => {
    const next = recordOpened(["a", "b"], "a");
    expect(next).toEqual(["b", "a"]);
    expect(getContinueSlug(next)).toBe("a");
    expect(getContinueSlug([])).toBeNull();
  });

  it("computes the opened share of a series", () => {
    expect(getOpenedShare(["a", "x"], ["a", "b"])).toBe(0.5);
    expect(getOpenedShare(["a"], [])).toBe(0);
  });
});
