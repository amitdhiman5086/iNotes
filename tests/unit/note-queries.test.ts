import { describe, expect, it } from "vitest";
import {
  getPublishedNoteBySlug,
  listOwnerNotes,
  listPublishedNotes,
  listPublishedNotesInFolder,
  type NoteRow,
  type NoteSummaryRow,
} from "@/features/notes/queries";
import { createStubClient } from "./supabase-fetch-stub";

function noteRow(overrides: Partial<NoteRow> = {}): NoteRow {
  return {
    id: "n1",
    owner_id: "owner-1",
    folder_id: "f1",
    slug: "first-note",
    title: "First Note",
    topic: "General",
    tags: ["a"],
    status: "published",
    position: 2,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-02T00:00:00Z",
    published_at: "2026-12-03T00:00:00Z",
    content_md: "# Hello",
    blocks: [{ id: "b1", type: "paragraph", props: {} }],
    ...overrides,
  };
}

function summaryRow(overrides: Partial<NoteRow> = {}): NoteSummaryRow {
  const { content_md, blocks, ...summary } = noteRow(overrides);
  expect(content_md).toBeDefined();
  expect(blocks).toBeDefined();
  return summary;
}

describe("public note queries", () => {
  it("listPublishedNotes selects summary columns without content_md ordered by published_at desc", async () => {
    const { client, requests } = createStubClient([{ body: [summaryRow()] }]);

    const notes = await listPublishedNotes(client);

    expect(requests[0].pathname).toBe("/rest/v1/notes");
    expect(requests[0].searchParams.get("select")).not.toContain("content_md");
    expect(requests[0].searchParams.get("status")).toBe("eq.published");
    expect(requests[0].searchParams.get("order")).toBe("published_at.desc");
    expect(notes[0]).not.toHaveProperty("contentMd");
    expect(notes[0].folderId).toBe("f1");
  });

  it("listPublishedNotesInFolder filters by folder_id ordered by position then title", async () => {
    const { client, requests } = createStubClient([{ body: [] }]);

    await expect(listPublishedNotesInFolder(client, "f1")).resolves.toEqual([]);

    expect(requests[0].searchParams.get("folder_id")).toBe("eq.f1");
    expect(requests[0].searchParams.get("status")).toBe("eq.published");
    expect(requests[0].searchParams.get("order")).toBe(
      "position.asc,title.asc"
    );
  });

  it("getPublishedNoteBySlug maps content_md, folder_id and position and returns null when missing", async () => {
    const { client, requests } = createStubClient([
      { body: [noteRow()] },
      { body: [] },
    ]);

    const note = await getPublishedNoteBySlug(client, "first-note");
    const missing = await getPublishedNoteBySlug(client, "nope");

    expect(requests[0].searchParams.get("slug")).toBe("eq.first-note");
    expect(requests[0].searchParams.get("select")).toContain("content_md");
    expect(note).toMatchObject({
      contentMd: "# Hello",
      folderId: "f1",
      position: 2,
      publishedAt: "2026-12-03T00:00:00Z",
    });
    expect(missing).toBeNull();
  });

  it("getPublishedNoteBySlug selects blocks and falls back to [] when blocks is malformed", async () => {
    const { client, requests } = createStubClient([
      { body: [noteRow()] },
      { body: [noteRow({ blocks: "oops" })] },
    ]);

    const ok = await getPublishedNoteBySlug(client, "first-note");
    const bad = await getPublishedNoteBySlug(client, "first-note");

    expect(requests[0].searchParams.get("select")).toContain("blocks");
    expect(ok?.blocks).toEqual([{ id: "b1", type: "paragraph", props: {} }]);
    expect(bad?.blocks).toEqual([]);
  });

  it("throws on Supabase error", async () => {
    const { client } = createStubClient([
      { status: 500, body: { message: "boom", code: "XX000" } },
    ]);

    await expect(listPublishedNotes(client)).rejects.toThrow(
      "Failed to load notes: boom"
    );
  });
});

describe("owner note queries", () => {
  it("listOwnerNotes filters by owner_id, includes drafts, orders by updated_at desc", async () => {
    const { client, requests } = createStubClient([
      { body: [summaryRow({ status: "draft" })] },
    ]);

    const notes = await listOwnerNotes(client, "owner-1");

    expect(requests[0].searchParams.get("owner_id")).toBe("eq.owner-1");
    expect(requests[0].searchParams.has("status")).toBe(false);
    expect(requests[0].searchParams.get("order")).toBe("updated_at.desc");
    expect(notes[0].status).toBe("draft");
  });
});
