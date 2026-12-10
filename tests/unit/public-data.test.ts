import { describe, expect, it } from "vitest";
import { loadPublicFolder } from "@/features/folders/public-data";
import type { FolderRow } from "@/features/folders/queries";
import {
  loadPublicLibrary,
  loadPublicNote,
} from "@/features/notes/public-data";
import type { NoteRow } from "@/features/notes/queries";
import { createStubClient } from "./supabase-fetch-stub";

function folderRow(overrides: Partial<FolderRow>): FolderRow {
  return {
    id: "s1",
    owner_id: "o",
    parent_id: null,
    slug: "series",
    title: "Series",
    description: null,
    position: 0,
    status: "published",
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    ...overrides,
  };
}

function noteRow(overrides: Partial<NoteRow> = {}): NoteRow {
  return {
    id: "n1",
    owner_id: "o",
    folder_id: null,
    slug: "note",
    title: "Note",
    topic: "T",
    tags: [],
    status: "published",
    position: 0,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-02T00:00:00Z",
    published_at: "2026-12-03T00:00:00Z",
    blocks: [],
    ...overrides,
  };
}

const ERROR = { status: 404, body: { message: "missing" } };

describe("loadPublicLibrary", () => {
  it("returns empty data for a null client", async () => {
    expect(await loadPublicLibrary(null)).toEqual({
      notes: [],
      folders: [],
      series: [],
    });
  });

  it("keeps only folderless notes and no series when the folders query fails", async () => {
    const { client } = createStubClient([
      { body: [noteRow({ id: "a" }), noteRow({ id: "b", folder_id: "s1" })] },
      ERROR,
    ]);
    const data = await loadPublicLibrary(client);
    expect(data.notes.map((n) => n.id)).toEqual(["a"]);
    expect(data.series).toEqual([]);
  });

  it("returns no notes when the notes query fails", async () => {
    const { client } = createStubClient([ERROR, { body: [folderRow({})] }]);
    const data = await loadPublicLibrary(client);
    expect(data.notes).toEqual([]);
    expect(data.series.map((s) => s.slug)).toEqual(["series"]);
  });

  it("hides notes under unreachable folders", async () => {
    const { client } = createStubClient([
      { body: [noteRow({ id: "a", folder_id: "c1" })] },
      { body: [folderRow({ id: "c1", slug: "c1", parent_id: "gone" })] },
    ]);
    const data = await loadPublicLibrary(client);
    expect(data.notes).toEqual([]);
    expect(data.series).toEqual([]);
  });
});

describe("loadPublicNote", () => {
  it("returns null for a null client", async () => {
    expect(await loadPublicNote(null, "x")).toBeNull();
  });

  it("returns the note with an empty trail when it has no folder", async () => {
    const { client } = createStubClient([{ body: noteRow() }]);
    const result = await loadPublicNote(client, "note");
    expect(result?.trail).toEqual([]);
  });

  it("returns the folder trail for a note in a published chapter", async () => {
    const { client } = createStubClient([
      { body: noteRow({ folder_id: "c1" }) },
      {
        body: [
          folderRow({}),
          folderRow({ id: "c1", slug: "c1", parent_id: "s1" }),
        ],
      },
    ]);
    const result = await loadPublicNote(client, "note");
    expect(result?.trail.map((f) => f.slug)).toEqual(["series", "c1"]);
  });

  it("returns null for a note under a draft chapter", async () => {
    const { client } = createStubClient([
      { body: noteRow({ folder_id: "c1" }) },
      { body: [folderRow({})] },
    ]);
    expect(await loadPublicNote(client, "note")).toBeNull();
  });

  it("fails closed when the folders query errors", async () => {
    const { client } = createStubClient([
      { body: noteRow({ folder_id: "c1" }) },
      ERROR,
    ]);
    expect(await loadPublicNote(client, "note")).toBeNull();
  });
});

describe("loadPublicFolder", () => {
  it("returns null when the folders query fails", async () => {
    const { client } = createStubClient([ERROR]);
    expect(await loadPublicFolder(client, "series")).toBeNull();
  });

  it("returns null for a slug under a draft series", async () => {
    const { client } = createStubClient([
      {
        body: [
          folderRow({ id: "s1", status: "draft" }),
          folderRow({ id: "c1", slug: "c1", parent_id: "s1" }),
        ],
      },
    ]);
    expect(await loadPublicFolder(client, "c1")).toBeNull();
  });

  it("returns folder, children and notes", async () => {
    const { client } = createStubClient([
      {
        body: [
          folderRow({}),
          folderRow({ id: "c1", slug: "c1", parent_id: "s1" }),
        ],
      },
      { body: [noteRow({ folder_id: "s1" })] },
    ]);
    const result = await loadPublicFolder(client, "series");
    expect(result?.children.map((f) => f.slug)).toEqual(["c1"]);
    expect(result?.notes).toHaveLength(1);
  });
});

describe("loadPublicNote neighbors", () => {
  it("returns previous and next notes from the same folder", async () => {
    const { client } = createStubClient([
      { body: noteRow({ id: "n2", slug: "b", folder_id: "s1", position: 1 }) },
      { body: [folderRow({})] },
      {
        body: [
          noteRow({ id: "n1", slug: "a", folder_id: "s1", position: 0 }),
          noteRow({ id: "n2", slug: "b", folder_id: "s1", position: 1 }),
          noteRow({ id: "n3", slug: "c", folder_id: "s1", position: 2 }),
        ],
      },
    ]);
    const result = await loadPublicNote(client, "b");
    expect(result?.neighbors.previous?.slug).toBe("a");
    expect(result?.neighbors.next?.slug).toBe("c");
  });

  it("keeps the note when the siblings query fails", async () => {
    const { client } = createStubClient([
      { body: noteRow({ folder_id: "s1" }) },
      { body: [folderRow({})] },
      ERROR,
    ]);
    const result = await loadPublicNote(client, "note");
    expect(result?.neighbors).toEqual({ previous: null, next: null });
  });
});
