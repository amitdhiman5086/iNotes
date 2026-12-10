import { describe, expect, it } from "vitest";
import type { BlockInstance } from "@/blocks/types";
import { getSeriesNeighbors } from "@/features/notes/neighbors";
import { collectHeadings } from "@/features/notes/toc";
import type { NoteSummary } from "@/features/notes/types";

function summary(slug: string, position: number, title = slug): NoteSummary {
  return {
    id: slug,
    ownerId: "o",
    folderId: "f",
    slug,
    title,
    topic: "t",
    tags: [],
    status: "published",
    position,
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z",
    publishedAt: null,
  };
}

describe("getSeriesNeighbors", () => {
  const siblings = [summary("c", 2), summary("a", 0), summary("b", 1)];

  it("orders siblings by position and returns the adjacent notes", () => {
    const result = getSeriesNeighbors(siblings, "b");
    expect(result.previous?.slug).toBe("a");
    expect(result.next?.slug).toBe("c");
  });

  it("has no previous for the first note and no next for the last", () => {
    expect(getSeriesNeighbors(siblings, "a").previous).toBeNull();
    expect(getSeriesNeighbors(siblings, "c").next).toBeNull();
  });

  it("breaks position ties by title", () => {
    const tied = [summary("z", 1, "Zed"), summary("y", 1, "Alpha")];
    expect(getSeriesNeighbors(tied, "y").next?.slug).toBe("z");
  });

  it("returns no neighbors for a lone or unknown note", () => {
    expect(getSeriesNeighbors([summary("a", 0)], "a")).toEqual({
      previous: null,
      next: null,
    });
    expect(getSeriesNeighbors(siblings, "missing")).toEqual({
      previous: null,
      next: null,
    });
  });
});

describe("collectHeadings", () => {
  it("lists headings in order, including nested ones, and skips other blocks", () => {
    const blocks: BlockInstance[] = [
      { id: "h1", type: "heading", props: { text: "One", level: 1 } },
      { id: "p", type: "paragraph", props: { text: [{ text: "x" }] } },
      {
        id: "col",
        type: "columns",
        props: { count: 2 },
        children: [{ id: "h2", type: "heading", props: { text: "Two", level: 2 } }],
      },
    ];
    expect(collectHeadings(blocks)).toEqual([
      { id: "section-h1", text: "One", level: 1 },
      { id: "section-h2", text: "Two", level: 2 },
    ]);
  });
});
