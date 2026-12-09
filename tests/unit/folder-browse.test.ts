import { describe, expect, it } from "vitest";
import {
  filterReachableNotes,
  getFolderTrail,
  indexReachableFolders,
  resolveFolderBySlug,
} from "@/features/folders/browse";
import type { FolderRecord } from "@/features/folders/types";

function folder(overrides: Partial<FolderRecord>): FolderRecord {
  return {
    id: "f",
    ownerId: "o",
    parentId: null,
    slug: "f",
    title: "F",
    description: null,
    position: 0,
    status: "published",
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z",
    ...overrides,
  };
}

const SERIES = folder({ id: "s", slug: "backend", title: "Backend" });
const CH_B = folder({ id: "c2", slug: "ch-b", title: "B", parentId: "s", position: 2 });
const CH_A = folder({ id: "c1", slug: "ch-a", title: "A", parentId: "s", position: 1 });

describe("folder browse helpers", () => {
  it("builds a root-to-leaf trail for a chapter", () => {
    const reachable = indexReachableFolders([SERIES, CH_A]);
    expect(getFolderTrail(reachable, "c1")?.map((f) => f.slug)).toEqual([
      "backend",
      "ch-a",
    ]);
  });

  it("treats folders under a draft or missing ancestor as unreachable", () => {
    const draft = folder({ id: "d", slug: "d", status: "draft" });
    const under = folder({ id: "u", slug: "u", parentId: "d" });
    const orphan = folder({ id: "x", slug: "x", parentId: "gone" });
    const reachable = indexReachableFolders([draft, under, orphan, SERIES]);
    expect([...reachable.keys()]).toEqual(["s"]);
    expect(resolveFolderBySlug([draft, under], "u")).toBeNull();
  });

  it("returns null for cycles", () => {
    const a = folder({ id: "a", slug: "a", parentId: "b" });
    const b = folder({ id: "b", slug: "b", parentId: "a" });
    expect(indexReachableFolders([a, b]).size).toBe(0);
  });

  it("resolves a folder by slug with ordered children", () => {
    const resolved = resolveFolderBySlug([CH_B, CH_A, SERIES], "backend");
    expect(resolved?.trail.map((f) => f.slug)).toEqual(["backend"]);
    expect(resolved?.children.map((f) => f.slug)).toEqual(["ch-a", "ch-b"]);
    expect(resolveFolderBySlug([SERIES], "missing")).toBeNull();
  });

  it("keeps notes with no folder or a reachable folder", () => {
    const reachable = indexReachableFolders([SERIES]);
    const notes = [
      { id: "1", folderId: null },
      { id: "2", folderId: "s" },
      { id: "3", folderId: "hidden" },
    ];
    expect(filterReachableNotes(notes, reachable).map((n) => n.id)).toEqual([
      "1",
      "2",
    ]);
  });
});
