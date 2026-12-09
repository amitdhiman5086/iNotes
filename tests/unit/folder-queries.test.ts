import { describe, expect, it } from "vitest";
import {
  getPublishedFolderBySlug,
  listPublishedFolders,
  type FolderRow,
} from "@/features/folders/queries";
import { createStubClient } from "./supabase-fetch-stub";

function folderRow(overrides: Partial<FolderRow> = {}): FolderRow {
  return {
    id: "f1",
    owner_id: "owner-1",
    parent_id: null,
    slug: "series-one",
    title: "Series One",
    description: null,
    position: 0,
    status: "published",
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-02T00:00:00Z",
    ...overrides,
  };
}

describe("public folder queries", () => {
  it("listPublishedFolders requests published folders ordered by position then title and maps rows", async () => {
    const { client, requests } = createStubClient([
      { body: [folderRow({ parent_id: "f0", description: "About" })] },
    ]);

    const folders = await listPublishedFolders(client);

    expect(requests[0].pathname).toBe("/rest/v1/folders");
    expect(requests[0].searchParams.get("status")).toBe("eq.published");
    expect(requests[0].searchParams.get("order")).toBe(
      "position.asc,title.asc"
    );
    expect(folders).toEqual([
      {
        id: "f1",
        ownerId: "owner-1",
        parentId: "f0",
        slug: "series-one",
        title: "Series One",
        description: "About",
        position: 0,
        status: "published",
        createdAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-02T00:00:00Z",
      },
    ]);
  });

  it("getPublishedFolderBySlug returns null when no published folder matches", async () => {
    const { client, requests } = createStubClient([{ body: [] }]);

    await expect(getPublishedFolderBySlug(client, "missing")).resolves.toBeNull();
    expect(requests[0].searchParams.get("slug")).toBe("eq.missing");
    expect(requests[0].searchParams.get("status")).toBe("eq.published");
  });

  it("throws a descriptive error when Supabase returns an error", async () => {
    const { client } = createStubClient([
      { status: 500, body: { message: "boom", code: "XX000" } },
    ]);

    await expect(listPublishedFolders(client)).rejects.toThrow(
      "Failed to load folders: boom"
    );
  });
});
