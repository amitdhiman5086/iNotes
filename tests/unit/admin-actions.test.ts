import { beforeEach, describe, expect, it, vi } from "vitest";
import { PUBLIC_CACHE_TAGS } from "@/config/constants";
import { toActionError } from "@/features/admin/action-result";
import { revalidatePublicContent } from "@/features/admin/revalidate";
import { seedStarterContent } from "@/features/admin/actions/seed-starter";
import { loadAdminDashboard } from "@/features/admin/dashboard-data";
import { blockRegistry, blocksSchema, validateBlocksForWrite } from "@/blocks";
import { SAMPLE_NOTES } from "@/data/sample-notes";
import { buildStarterSeed } from "@/features/admin/starter-seed";
import {
  createFolder,
  deleteFolder,
  updateFolder,
} from "@/features/folders/actions";
import { parseFolderInput, slugify } from "@/features/folders/validation";
import { moveNoteToFolder, setNotePublished } from "@/features/notes/actions";
import {
  createStubClient,
  type StubResponse,
} from "./supabase-fetch-stub";

const { revalidatePath, revalidateTag } = vi.hoisted(() => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath, revalidateTag }));

beforeEach(() => {
  revalidatePath.mockClear();
  revalidateTag.mockClear();
});

describe("toActionError", () => {
  it("maps 23505, 23514 and other codes", () => {
    expect(toActionError({ code: "23505" })).toBe("slugTaken");
    expect(toActionError({ code: "23514" })).toBe("cycle");
    expect(toActionError({ code: "23503" })).toBe("invalid");
    expect(toActionError({ code: "42P01" })).toBe("failed");
    expect(toActionError(null)).toBe("failed");
  });
});

describe("revalidatePublicContent", () => {
  it("hits home, sitemap, folder and note patterns, and admin", () => {
    revalidatePublicContent();

    expect(revalidatePath.mock.calls).toEqual([
      ["/"],
      ["/sitemap.xml"],
      ["/(public)/folders/[slug]", "page"],
      ["/(public)/notes/[slug]", "page"],
      ["/admin"],
    ]);
  });

  it("expires every public read tag at once", () => {
    revalidatePublicContent();

    expect(revalidateTag.mock.calls).toEqual(
      Object.values(PUBLIC_CACHE_TAGS).map((tag) => [tag, { expire: 0 }])
    );
  });
});

const OWNER = "11111111-1111-4111-8111-111111111111";
const NOTE_ID = "22222222-2222-4222-8222-222222222222";

const { getOwnerSession } = vi.hoisted(() => ({ getOwnerSession: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ getOwnerSession }));

function signIn(responses: StubResponse[]) {
  const stub = createStubClient(responses);
  getOwnerSession.mockResolvedValue({
    supabase: stub.client,
    user: { id: OWNER },
  });
  return stub;
}

describe("setNotePublished", () => {
  beforeEach(() => {
    getOwnerSession.mockReset();
  });

  it("rejects unauthenticated without fetching", async () => {
    getOwnerSession.mockResolvedValue(null);
    expect(await setNotePublished(NOTE_ID, true)).toEqual({
      ok: false,
      error: "unauthorized",
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("rejects non-uuid id and non-boolean flag without fetching", async () => {
    const { calls } = signIn([]);
    expect(await setNotePublished("nope", true)).toEqual({
      ok: false,
      error: "invalid",
    });
    const untrusted = setNotePublished as (
      id: string,
      flag: unknown
    ) => Promise<unknown>;
    expect(await untrusted(NOTE_ID, "yes")).toEqual({
      ok: false,
      error: "invalid",
    });
    expect(calls).toHaveLength(0);
  });

  it("publish PATCHes status and published_at filtered by id and owner_id", async () => {
    const { calls } = signIn([{ body: [{ id: NOTE_ID }] }]);
    expect(await setNotePublished(NOTE_ID, true)).toEqual({
      ok: true,
      data: undefined,
    });
    const [call] = calls;
    expect(call.method).toBe("PATCH");
    expect(call.url.searchParams.get("id")).toBe(`eq.${NOTE_ID}`);
    expect(call.url.searchParams.get("owner_id")).toBe(`eq.${OWNER}`);
    expect(call.body).toMatchObject({ status: "published" });
    expect(Object.keys(call.body as object)).toContain("published_at");
  });

  it("unpublish PATCHes draft only", async () => {
    const { calls } = signIn([{ body: [{ id: NOTE_ID }] }]);
    await setNotePublished(NOTE_ID, false);
    expect(calls[0].body).toEqual({ status: "draft" });
  });

  it("returns notFound when no row matched", async () => {
    signIn([{ body: [] }]);
    expect(await setNotePublished(NOTE_ID, true)).toEqual({
      ok: false,
      error: "notFound",
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("returns failed on db error without revalidating", async () => {
    signIn([{ status: 500, body: { message: "boom" } }]);
    expect(await setNotePublished(NOTE_ID, true)).toEqual({
      ok: false,
      error: "failed",
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("revalidates public content on success", async () => {
    signIn([{ body: [{ id: NOTE_ID }] }]);
    await setNotePublished(NOTE_ID, true);
    expect(revalidatePath).toHaveBeenCalledWith("/");
  });
});

describe("moveNoteToFolder", () => {
  const FOLDER_ID = "33333333-3333-4333-8333-333333333333";

  beforeEach(() => {
    getOwnerSession.mockReset();
  });

  it("rejects unauthenticated and invalid ids without fetching", async () => {
    getOwnerSession.mockResolvedValue(null);
    expect(await moveNoteToFolder(NOTE_ID, FOLDER_ID)).toEqual({
      ok: false,
      error: "unauthorized",
    });

    const { calls } = signIn([]);
    expect(await moveNoteToFolder("nope", FOLDER_ID)).toEqual({
      ok: false,
      error: "invalid",
    });
    expect(await moveNoteToFolder(NOTE_ID, "nope")).toEqual({
      ok: false,
      error: "invalid",
    });
    expect(calls).toHaveLength(0);
  });

  it("rejects when target folder does not exist for owner", async () => {
    const { calls } = signIn([{ body: [] }]);
    expect(await moveNoteToFolder(NOTE_ID, FOLDER_ID)).toEqual({
      ok: false,
      error: "invalid",
    });
    expect(calls).toHaveLength(1);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("moves note into a valid owner folder and revalidates", async () => {
    const { calls } = signIn([
      { body: [{ id: FOLDER_ID }] },
      { body: [{ id: NOTE_ID }] },
    ]);
    expect(await moveNoteToFolder(NOTE_ID, FOLDER_ID)).toEqual({
      ok: true,
      data: undefined,
    });
    expect(calls[1].method).toBe("PATCH");
    expect(calls[1].body).toEqual({ folder_id: FOLDER_ID });
    expect(calls[1].url.searchParams.get("id")).toBe(`eq.${NOTE_ID}`);
    expect(calls[1].url.searchParams.get("owner_id")).toBe(`eq.${OWNER}`);
    expect(revalidatePath).toHaveBeenCalledWith("/");
  });

  it("unfiles note with null folderId without checking folders", async () => {
    const { calls } = signIn([{ body: [{ id: NOTE_ID }] }]);
    expect(await moveNoteToFolder(NOTE_ID, null)).toEqual({
      ok: true,
      data: undefined,
    });
    expect(calls).toHaveLength(1);
    expect(calls[0].body).toEqual({ folder_id: null });
    expect(revalidatePath).toHaveBeenCalledWith("/");
  });

  it("returns notFound when note row is missing", async () => {
    signIn([{ body: [] }]);
    expect(await moveNoteToFolder(NOTE_ID, null)).toEqual({
      ok: false,
      error: "notFound",
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("folder validation", () => {
  const valid = {
    title: "  AI Systems ",
    slug: "",
    parentId: null,
    position: 0,
    published: false,
  };

  it("slugify derives a kebab slug", () => {
    expect(slugify("  AI Systems & Agents! ")).toBe("ai-systems-agents");
    expect(slugify("Café Notes")).toBe("cafe-notes");
  });

  it("parseFolderInput trims title and derives slug", () => {
    expect(parseFolderInput(valid)).toEqual({
      title: "AI Systems",
      slug: "ai-systems",
      parentId: null,
      position: 0,
      published: false,
    });
  });

  it("parseFolderInput rejects empty title, bad slug, float position, non-uuid parent", () => {
    expect(parseFolderInput({ ...valid, title: "   " })).toBeNull();
    expect(parseFolderInput({ ...valid, slug: "Bad Slug" })).toBeNull();
    expect(parseFolderInput({ ...valid, position: 1.5 })).toBeNull();
    expect(parseFolderInput({ ...valid, position: -1 })).toBeNull();
    expect(parseFolderInput({ ...valid, parentId: "root" })).toBeNull();
    expect(parseFolderInput({ ...valid, published: "yes" })).toBeNull();
    expect(parseFolderInput(null)).toBeNull();
  });
});

describe("createFolder", () => {
  const input = {
    title: "AI Systems",
    slug: "ai-systems",
    parentId: null,
    position: 2,
    published: true,
  };

  beforeEach(() => {
    getOwnerSession.mockReset();
  });

  it("rejects unauthenticated and invalid input without fetching", async () => {
    getOwnerSession.mockResolvedValue(null);
    expect(await createFolder(input)).toEqual({
      ok: false,
      error: "unauthorized",
    });
    const { calls } = signIn([]);
    expect(await createFolder({ ...input, title: "" })).toEqual({
      ok: false,
      error: "invalid",
    });
    expect(calls).toHaveLength(0);
  });

  it("inserts owner_id and status then revalidates", async () => {
    const { calls } = signIn([{ status: 201, body: [{ id: NOTE_ID }] }]);
    expect(await createFolder(input)).toEqual({
      ok: true,
      data: { id: NOTE_ID },
    });
    expect(calls[0].method).toBe("POST");
    expect(calls[0].body).toEqual({
      owner_id: OWNER,
      title: "AI Systems",
      slug: "ai-systems",
      parent_id: null,
      position: 2,
      status: "published",
    });
    expect(revalidatePath).toHaveBeenCalledWith("/");
  });

  it("maps unique violation to slugTaken", async () => {
    signIn([{ status: 409, body: { code: "23505", message: "dup" } }]);
    expect(await createFolder(input)).toEqual({
      ok: false,
      error: "slugTaken",
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("updateFolder", () => {
  const input = {
    title: "Renamed",
    slug: "renamed",
    parentId: null,
    position: 1,
    published: false,
  };

  beforeEach(() => {
    getOwnerSession.mockReset();
  });

  it("PATCHes the body filtered by id and owner_id", async () => {
    const { calls } = signIn([{ body: [{ id: NOTE_ID }] }]);
    expect(await updateFolder(NOTE_ID, input)).toEqual({
      ok: true,
      data: undefined,
    });
    expect(calls[0].method).toBe("PATCH");
    expect(calls[0].url.searchParams.get("id")).toBe(`eq.${NOTE_ID}`);
    expect(calls[0].url.searchParams.get("owner_id")).toBe(`eq.${OWNER}`);
    expect(calls[0].body).toEqual({
      title: "Renamed",
      slug: "renamed",
      parent_id: null,
      position: 1,
      status: "draft",
    });
    expect(revalidatePath).toHaveBeenCalledWith("/");
  });

  it("returns cycle for a self-parent without fetching", async () => {
    const { calls } = signIn([]);
    expect(await updateFolder(NOTE_ID, { ...input, parentId: NOTE_ID })).toEqual(
      { ok: false, error: "cycle" }
    );
    expect(calls).toHaveLength(0);
  });

  it("returns unauthorized without fetching", async () => {
    getOwnerSession.mockResolvedValue(null);
    expect(await updateFolder(NOTE_ID, input)).toEqual({
      ok: false,
      error: "unauthorized",
    });
  });

  it("maps foreign key violation to invalid", async () => {
    signIn([{ status: 409, body: { code: "23503", message: "fk" } }]);
    expect(await updateFolder(NOTE_ID, input)).toEqual({
      ok: false,
      error: "invalid",
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("maps database 23514 to cycle", async () => {
    signIn([{ status: 400, body: { code: "23514", message: "cycle" } }]);
    expect(await updateFolder(NOTE_ID, input)).toEqual({
      ok: false,
      error: "cycle",
    });
  });
});

describe("deleteFolder", () => {
  beforeEach(() => {
    getOwnerSession.mockReset();
  });

  it("returns unauthorized without fetching", async () => {
    getOwnerSession.mockResolvedValue(null);
    expect(await deleteFolder(NOTE_ID)).toEqual({
      ok: false,
      error: "unauthorized",
    });
  });

  it("refuses when subfolders exist and does not delete", async () => {
    const { calls } = signIn([{ body: [{ id: OWNER }] }]);
    expect(await deleteFolder(NOTE_ID)).toEqual({
      ok: false,
      error: "hasChildren",
    });
    expect(calls).toHaveLength(1);
    expect(calls[0].method).toBe("GET");
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("deletes a leaf folder and revalidates", async () => {
    const { calls } = signIn([{ body: [] }, { body: [{ id: NOTE_ID }] }]);
    expect(await deleteFolder(NOTE_ID)).toEqual({ ok: true, data: undefined });
    expect(calls[1].method).toBe("DELETE");
    expect(calls[1].url.searchParams.get("owner_id")).toBe(`eq.${OWNER}`);
    expect(revalidatePath).toHaveBeenCalledWith("/");
  });

  it("returns notFound when the delete matched no row", async () => {
    signIn([{ body: [] }, { body: [] }]);
    expect(await deleteFolder(NOTE_ID)).toEqual({
      ok: false,
      error: "notFound",
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("starter seed", () => {
  beforeEach(() => {
    getOwnerSession.mockReset();
  });

  it("buildStarterSeed is deterministic and owner-scoped", () => {
    const now = "2026-12-09T00:00:00.000Z";
    const seed = buildStarterSeed(OWNER, now);
    expect(buildStarterSeed(OWNER, now)).toEqual(seed);
    expect(seed.folders.length).toBeGreaterThan(0);
    expect(seed.folders.every((f) => f.owner_id === OWNER)).toBe(true);
    expect(seed.notes.every((n) => n.owner_id === OWNER)).toBe(true);
    const folderSlugs = new Set(seed.folders.map((f) => f.slug));
    expect(seed.notes.every((n) => folderSlugs.has(n.folderSlug))).toBe(true);
    for (const note of seed.notes) {
      expect(note.published_at).toBe(
        note.status === "published" ? now : null
      );
    }
  });

  it("starter seed notes carry blocks that pass blocksSchema and registry validateProps, with no content_md key", () => {
    const { notes } = buildStarterSeed(OWNER, "now");
    expect(notes.length).toBe(SAMPLE_NOTES.length);
    for (const note of notes) {
      expect(note).not.toHaveProperty("content_md");
      expect(note.blocks.length).toBeGreaterThan(0);
      expect(blocksSchema.safeParse(note.blocks).success).toBe(true);
      for (const block of note.blocks) {
        expect(blockRegistry.get(block.type)?.validateProps(block.props)).toBe(
          true
        );
      }
    }
  });

  it("every seeded note passes owner write validation and includes the RAG flashcard", () => {
    for (const note of buildStarterSeed(OWNER, "now").notes) {
      expect(
        validateBlocksForWrite(blockRegistry, note.blocks, new Set(), "owner").ok
      ).toBe(true);
    }
    expect(
      SAMPLE_NOTES.some((note) =>
        note.blocks.some((block) => block.id === "blk_rag_7" && block.type === "flashcard")
      )
    ).toBe(true);
  });

  it("every SAMPLE_NOTES block id is unique within its note", () => {
    for (const note of SAMPLE_NOTES) {
      const ids = note.blocks.map((block) => block.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("sends ignore-duplicates for folders and notes and reports counts", async () => {
    const seed = buildStarterSeed(OWNER, "now");
    const { calls } = signIn([
      { status: 201, body: seed.folders.map((_, i) => ({ id: `f${i}` })) },
      {
        body: seed.folders.map((f, i) => ({ id: `f${i}`, slug: f.slug })),
      },
      { status: 201, body: seed.notes.map((_, i) => ({ id: `n${i}` })) },
    ]);
    expect(await seedStarterContent()).toEqual({
      ok: true,
      data: { folders: seed.folders.length, notes: seed.notes.length },
    });
    expect(calls[0].prefer).toContain("resolution=ignore-duplicates");
    expect(calls[0].url.searchParams.get("on_conflict")).toBe("slug");
    expect(calls[2].prefer).toContain("resolution=ignore-duplicates");
    const noteBodies = calls[2].body as { folder_id: string | null }[];
    expect(noteBodies.every((n) => n.folder_id !== null)).toBe(true);
    expect(revalidatePath).toHaveBeenCalledWith("/");
  });

  it("re-run with existing rows returns zero counts and still succeeds", async () => {
    const seed = buildStarterSeed(OWNER, "now");
    signIn([
      { body: [] },
      { body: seed.folders.map((f, i) => ({ id: `f${i}`, slug: f.slug })) },
      { body: [] },
    ]);
    expect(await seedStarterContent()).toEqual({
      ok: true,
      data: { folders: 0, notes: 0 },
    });
  });

  it("folders error returns failed and skips notes", async () => {
    const { calls } = signIn([{ status: 500, body: { message: "boom" } }]);
    expect(await seedStarterContent()).toEqual({
      ok: false,
      error: "failed",
    });
    expect(calls).toHaveLength(1);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated", async () => {
    getOwnerSession.mockResolvedValue(null);
    expect(await seedStarterContent()).toEqual({
      ok: false,
      error: "unauthorized",
    });
  });
});

describe("loadAdminDashboard", () => {
  it("returns null sections on query errors", async () => {
    const { client } = createStubClient([
      { status: 400, body: { message: "column folder_id does not exist" } },
      { status: 404, body: { message: "relation folders does not exist" } },
    ]);
    expect(await loadAdminDashboard(client, OWNER)).toEqual({
      notes: null,
      folders: null,
    });
  });

  it("returns mapped rows when both reads succeed", async () => {
    const { client, requests } = createStubClient([
      { body: [] },
      { body: [] },
    ]);
    expect(await loadAdminDashboard(client, OWNER)).toEqual({
      notes: [],
      folders: [],
    });
    expect(requests.every((u) => u.searchParams.get("owner_id") === `eq.${OWNER}`)).toBe(true);
  });
});
