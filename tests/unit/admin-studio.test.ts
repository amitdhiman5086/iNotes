import { describe, expect, it } from "vitest";
import { blockRegistry, validateBlocksForWrite } from "@/blocks";
import { NOTE_DEFAULT_TOPIC, NOTE_LIMITS } from "@/config/constants";
import { parseNoteMeta } from "@/features/notes/validation";
import { getOwnerNoteById } from "@/features/notes/queries";
import { createStubClient } from "./supabase-fetch-stub";

const OWNER = "11111111-1111-4111-8111-111111111111";
const NOTE_ID = "22222222-2222-4222-8222-222222222222";
const META = { title: "Title", published: false };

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

describe("slug generation", () => {
  it("falls back to the slugified title when slug is empty", () => {
    expect(
      parseNoteMeta({ ...META, title: "How DNS Works!", slug: "  " })?.slug
    ).toBe("how-dns-works");
  });

  it("keeps an explicit slug and rejects a bad one", () => {
    expect(parseNoteMeta({ ...META, slug: "my-slug" })?.slug).toBe("my-slug");
    expect(parseNoteMeta({ ...META, slug: "Bad Slug" })).toBeNull();
  });

  it("applies defaults and enforces title and tag caps", () => {
    const parsed = parseNoteMeta({ title: "T", published: false });
    expect(parsed).toMatchObject({
      topic: NOTE_DEFAULT_TOPIC,
      tags: [],
      folderId: null,
    });
    expect(parseNoteMeta({ ...META, title: "x".repeat(201) })).toBeNull();
    expect(
      parseNoteMeta({ ...META, tags: Array(NOTE_LIMITS.tagsMax + 1).fill("a") })
    ).toBeNull();
    expect(parseNoteMeta({ ...META, folderId: "nope" })).toBeNull();
    expect(parseNoteMeta({ ...META, title: "   " })).toBeNull();
  });
});

describe("getOwnerNoteById", () => {
  it("filters by id and owner_id and maps the row", async () => {
    const { client, requests } = createStubClient([
      {
        body: {
          id: NOTE_ID,
          owner_id: OWNER,
          folder_id: null,
          slug: "s",
          title: "T",
          topic: "General",
          tags: [],
          status: "draft",
          position: 0,
          created_at: "2026-01-01T00:00:00Z",
          updated_at: "2026-01-02T00:00:00Z",
          published_at: null,
          blocks: [],
        },
      },
    ]);
    const note = await getOwnerNoteById(client, OWNER, NOTE_ID);
    expect(note?.updatedAt).toBe("2026-01-02T00:00:00Z");
    expect(requests[0].searchParams.get("owner_id")).toBe(`eq.${OWNER}`);
    expect(requests[0].searchParams.get("id")).toBe(`eq.${NOTE_ID}`);
  });

  it("returns null when no row matches", async () => {
    const { client } = createStubClient([{ body: [] }]);
    expect(await getOwnerNoteById(client, OWNER, NOTE_ID)).toBeNull();
  });
});
