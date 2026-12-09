import { describe, expect, it } from "vitest";
import { buildFolderTree, type FolderRecord } from "@/features/folders";
import { flattenFolderTree, getDescendantIds } from "@/features/folders/tree";

function makeFolder(
  overrides: Partial<FolderRecord> & Pick<FolderRecord, "id" | "slug" | "title">
): FolderRecord {
  return {
    ownerId: "owner-1",
    parentId: null,
    description: null,
    position: 0,
    status: "published",
    createdAt: "2026-12-06T00:00:00Z",
    updatedAt: "2026-12-06T00:00:00Z",
    ...overrides,
  };
}

describe("buildFolderTree", () => {
  it("nests chapters under series and sorts deterministically by position then title", () => {
    const folders: FolderRecord[] = [
      makeFolder({
        id: "ch-2",
        parentId: "series-1",
        slug: "ch-2-tcp",
        title: "Chapter 2: TCP",
        position: 2,
      }),
      makeFolder({
        id: "series-2",
        slug: "ai-systems",
        title: "AI Systems",
        position: 2,
      }),
      makeFolder({
        id: "series-1",
        slug: "backend-first-principles",
        title: "Backend from First Principles",
        position: 1,
      }),
      makeFolder({
        id: "ch-1",
        parentId: "series-1",
        slug: "ch-1-http",
        title: "Chapter 1: HTTP",
        position: 1,
      }),
    ];

    const tree = buildFolderTree(folders);

    expect(tree.map((node) => node.slug)).toEqual([
      "backend-first-principles",
      "ai-systems",
    ]);
    expect(tree[0].children.map((node) => node.slug)).toEqual([
      "ch-1-http",
      "ch-2-tcp",
    ]);
  });

  it("promotes orphans and guards against parent cycles without throwing", () => {
    const folders: FolderRecord[] = [
      makeFolder({
        id: "orphan",
        parentId: "missing-parent",
        slug: "orphan-folder",
        title: "Orphan",
        position: 1,
      }),
      makeFolder({
        id: "a",
        parentId: "b",
        slug: "cycle-a",
        title: "Cycle A",
        position: 2,
      }),
      makeFolder({
        id: "b",
        parentId: "a",
        slug: "cycle-b",
        title: "Cycle B",
        position: 3,
      }),
    ];

    const tree = buildFolderTree(folders);

    expect(tree.map((node) => node.id)).toEqual(["orphan", "a", "b"]);
  });
});

describe("flattenFolderTree and getDescendantIds", () => {
  const folders: FolderRecord[] = [
    makeFolder({ id: "a", slug: "a", title: "A" }),
    makeFolder({ id: "b", parentId: "a", slug: "b", title: "B" }),
    makeFolder({ id: "c", parentId: "b", slug: "c", title: "C" }),
    makeFolder({ id: "d", slug: "d", title: "D", position: 1 }),
  ];

  it("flattens depth-first with depth", () => {
    const rows = flattenFolderTree(buildFolderTree(folders));
    expect(rows.map((r) => [r.folder.id, r.depth])).toEqual([
      ["a", 0],
      ["b", 1],
      ["c", 2],
      ["d", 0],
    ]);
  });

  it("collects every descendant id", () => {
    const [a] = buildFolderTree(folders);
    expect([...getDescendantIds(a)].sort()).toEqual(["b", "c"]);
  });
});
