import { createElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { blockRegistry, validateBlocksForWrite } from "@/blocks";
import {
  createBlockId,
  createDefaultBlock,
} from "@/features/admin/studio/block-factory";
import { blockTypeMessageKey } from "@/features/admin/studio/type-label";
import { planInsert, studioReducer } from "@/features/admin/studio/reducer";
import type { BlockInstance } from "@/blocks";
import {
  BLOCK_NESTING,
  NOTE_DEFAULT_TOPIC,
  NOTE_LIMITS,
  getAdminNotePath,
} from "@/config/constants";
import { parseNoteMeta } from "@/features/notes/validation";
import { getOwnerNoteById } from "@/features/notes/queries";
import {
  createNote,
  deleteNote,
  saveNote,
} from "@/features/notes/actions";
import {
  insertFolderOption,
  joinTags,
  metaFromNote,
  nextSlug,
  parseTags,
  toMetaInput,
} from "@/features/admin/studio/meta";
import {
  AI_FORMAT_ERROR_KEYS,
  mapAiFormatError,
  parseAiFormatResponse,
} from "@/features/admin/studio/ai-format";
import { AI_FORMAT_ERRORS } from "@/config/constants";
import enMessages from "../../messages/en.json";
import { createTryChange, withOptional } from "@/blocks/editors/fields";
import { headingPropsSchema } from "@/blocks/definitions/heading";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AiChatPanel } from "@/features/admin/components/studio/ai-chat-panel";
import { BlockCanvas } from "@/features/admin/components/studio/block-canvas";
import {
  BlockInspectorBody,
  BlockInspectorSheet,
} from "@/features/admin/components/studio/block-inspector-sheet";
import { ChildBlocks } from "@/features/admin/components/studio/child-block-editor";
import { EditableDiagram } from "@/features/admin/components/studio/editable-diagram";
import {
  mergeAdjacentSpans,
  serializeNodesToSpans,
  spansToEditableHtml,
} from "@/features/admin/components/studio/rich-span-serialize";
import { SlashMenu } from "@/features/admin/components/studio/slash-menu";
import { StudioTopBar } from "@/features/admin/components/studio/studio-top-bar";
import { buildDiagramGeometry } from "@/features/notes/components/sketch-diagram";
import { renderWithIntl } from "./admin-login-helper";
import { createStubClient, type StubResponse } from "./supabase-fetch-stub";

const { revalidatePath } = vi.hoisted(() => ({ revalidatePath: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath, revalidateTag: vi.fn() }));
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

const FOLDER_ID = "33333333-3333-4333-8333-333333333333";
const PREV = "2026-01-01T00:00:00Z";
const NEXT = "2026-01-02T00:00:00Z";
const SAVE_INPUT = {
  meta: { ...META, published: false },
  blocks: [heading("a")],
};

describe("note Server Actions", () => {
  beforeEach(() => {
    getOwnerSession.mockReset();
    revalidatePath.mockClear();
  });

  it("rejects unauthenticated callers without fetching", async () => {
    getOwnerSession.mockResolvedValue(null);
    const unauthorized = { ok: false, error: "unauthorized" };
    expect(await createNote(META)).toEqual(unauthorized);
    expect(await saveNote(NOTE_ID, SAVE_INPUT, PREV)).toEqual(unauthorized);
    expect(await deleteNote(NOTE_ID)).toEqual(unauthorized);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("rejects invalid id, meta or blocks without any request", async () => {
    const { calls } = signIn([]);
    const invalid = { ok: false, error: "invalid" };
    expect(await createNote({ title: "" })).toEqual(invalid);
    expect(await saveNote("nope", SAVE_INPUT, PREV)).toEqual(invalid);
    expect(
      await saveNote(NOTE_ID, { ...SAVE_INPUT, meta: { title: "" } }, PREV)
    ).toEqual(invalid);
    expect(
      await saveNote(
        NOTE_ID,
        { ...SAVE_INPUT, blocks: [{ id: "x", type: "nope", props: {} }] },
        PREV
      )
    ).toEqual(invalid);
    expect(await deleteNote("nope")).toEqual(invalid);
    expect(calls).toHaveLength(0);
  });

  it("rejects a folder the owner does not have", async () => {
    signIn([{ body: [] }]);
    expect(await createNote({ ...META, folderId: FOLDER_ID })).toEqual({
      ok: false,
      error: "invalid",
    });
  });

  it("createNote inserts a published note in a single request and revalidates", async () => {
    const { calls } = signIn([{ body: [{ id: NOTE_ID }] }]);
    expect(await createNote({ ...META, published: true })).toEqual({
      ok: true,
      data: { id: NOTE_ID },
    });
    expect(calls[0].method).toBe("POST");
    expect(calls).toHaveLength(1);
    expect(calls[0].body).toMatchObject({ blocks: [], status: "published" });
    expect(calls[0].body).toHaveProperty("published_at");
    expect(revalidatePath).toHaveBeenCalled();
  });

  it("createNote inserts a draft without published_at", async () => {
    const { calls } = signIn([{ body: [{ id: NOTE_ID }] }]);
    await createNote(META);
    expect(calls).toHaveLength(1);
    expect(calls[0].body).toMatchObject({ status: "draft" });
    expect(calls[0].body).not.toHaveProperty("published_at");
  });

  it("saveNote reports conflict when no row matches the token", async () => {
    signIn([{ body: [{ id: NOTE_ID, status: "draft" }] }, { body: [] }]);
    expect(await saveNote(NOTE_ID, SAVE_INPUT, PREV)).toEqual({
      ok: false,
      error: "conflict",
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("saveNote returns the new updatedAt and keeps owner authorship", async () => {
    const { calls } = signIn([
      { body: [{ id: NOTE_ID, status: "draft" }] },
      { body: [{ id: NOTE_ID, updated_at: NEXT }] },
    ]);
    const input = {
      ...SAVE_INPUT,
      blocks: [heading("a"), heading("b", "ai")],
    };
    expect(await saveNote(NOTE_ID, input, PREV)).toEqual({
      ok: true,
      data: { updatedAt: NEXT },
    });
    const patch = calls[1];
    expect(patch.url.searchParams.get("updated_at")).toBe(`eq.${PREV}`);
    expect(patch.url.searchParams.get("owner_id")).toBe(`eq.${OWNER}`);
    const body = patch.body as { blocks: { meta: { author: string } }[] };
    expect(body.blocks.map((b) => b.meta.author)).toEqual(["human", "ai"]);
    expect(revalidatePath).toHaveBeenCalled();
  });

  it("sets published_at only on a draft to published transition", async () => {
    const publish = { ...SAVE_INPUT, meta: { ...META, published: true } };
    const first = signIn([
      { body: [{ id: NOTE_ID, status: "draft" }] },
      { body: [{ id: NOTE_ID, updated_at: NEXT }] },
    ]);
    await saveNote(NOTE_ID, publish, PREV);
    expect(first.calls[1].body).toMatchObject({ status: "published" });
    expect(Object.keys(first.calls[1].body as object)).toContain(
      "published_at"
    );

    const again = signIn([
      { body: [{ id: NOTE_ID, status: "published" }] },
      { body: [{ id: NOTE_ID, updated_at: NEXT }] },
    ]);
    await saveNote(NOTE_ID, publish, PREV);
    expect(Object.keys(again.calls[1].body as object)).not.toContain(
      "published_at"
    );
  });

  it("deleteNote returns notFound or succeeds", async () => {
    signIn([{ body: [] }]);
    expect(await deleteNote(NOTE_ID)).toEqual({ ok: false, error: "notFound" });
    const { calls } = signIn([{ body: [{ id: NOTE_ID }] }]);
    expect(await deleteNote(NOTE_ID)).toEqual({ ok: true, data: undefined });
    expect(calls[0].method).toBe("DELETE");
    expect(calls[0].url.searchParams.get("owner_id")).toBe(`eq.${OWNER}`);
  });
});

describe("block reorder/delete reducer", () => {
  const a = heading("a") as BlockInstance;
  const b = heading("b") as BlockInstance;
  const c = heading("c") as BlockInstance;
  const ids = (blocks: BlockInstance[]) => blocks.map((block) => block.id);

  it("moves blocks up and down and is a no-op at the edges", () => {
    const list = [a, b, c];
    expect(ids(studioReducer(list, { type: "move", id: "b", direction: -1 }))).toEqual(["b", "a", "c"]);
    expect(ids(studioReducer(list, { type: "move", id: "b", direction: 1 }))).toEqual(["a", "c", "b"]);
    expect(studioReducer(list, { type: "move", id: "a", direction: -1 })).toBe(list);
    expect(studioReducer(list, { type: "move", id: "c", direction: 1 })).toBe(list);
  });

  it("removes and updates by id", () => {
    expect(ids(studioReducer([a, b], { type: "remove", id: "a" }))).toEqual(["b"]);
    const edited = { ...b, props: { level: 1, text: "New" } };
    expect(studioReducer([a, b], { type: "update", block: edited })[1]).toBe(edited);
  });

  it("set replaces the whole list by reference, which AI undo relies on", () => {
    const next = [b];
    expect(studioReducer([a, b], { type: "set", blocks: next })).toBe(next);
  });

  it("seeds valid props for every registered block type", () => {
    for (const definition of blockRegistry.list()) {
      const block = createDefaultBlock(blockRegistry, definition.type);
      expect(block?.id.startsWith("blk_")).toBe(true);
      expect(definition.validateProps(block?.props)).toBe(true);
      expect(
        validateBlocksForWrite(blockRegistry, [block], new Set(), "owner").ok
      ).toBe(true);
    }
    expect(createDefaultBlock(blockRegistry, "nope")).toBeNull();
    expect(createBlockId()).not.toBe(createBlockId());
  });

  it("insertMany re-ids collisions and keeps authorship", () => {
    const aiBlock = heading("a", "ai") as BlockInstance;
    const next = studioReducer([a], { type: "insertMany", blocks: [aiBlock] });
    expect(next).toHaveLength(2);
    expect(next[1].id).not.toBe("a");
    expect(next[1].meta?.author).toBe("ai");
  });

  it("planInsert reports how many incoming blocks were dropped", () => {
    const full = Array.from({ length: NOTE_LIMITS.blocksMax }, (_, i) =>
      heading(`k${i}`)
    ) as BlockInstance[];
    expect(planInsert(full, [a, b]).dropped).toBe(2);
    expect(planInsert(full.slice(1), [a, b])).toMatchObject({ dropped: 1 });
    expect(planInsert([], [a, b]).dropped).toBe(0);
  });

  it("has an English label for every registered block type", () => {
    for (const definition of blockRegistry.list()) {
      expect(
        Object.entries(enMessages.Blocks).find(
          ([key]) => key === blockTypeMessageKey(definition.type)
        )?.[1]
      ).toBeTruthy();
    }
  });

  it("inserts a block after afterId and falls back to appending when missing", () => {
    const inserted = studioReducer([a, c], {
      type: "add",
      block: b,
      afterId: "a",
    });
    expect(ids(inserted)).toEqual(["a", "b", "c"]);

    const fallback = studioReducer([a, b], {
      type: "add",
      block: c,
      afterId: "missing",
    });
    expect(ids(fallback)).toEqual(["a", "b", "c"]);
  });

  it("reorders blocks cleanly for drag-and-drop and is a no-op for missing ids", () => {
    const list = [a, b, c];
    expect(ids(studioReducer(list, { type: "reorder", id: "c", targetId: "a" }))).toEqual([
      "c",
      "a",
      "b",
    ]);
    expect(studioReducer(list, { type: "reorder", id: "a", targetId: "a" })).toBe(list);
    expect(studioReducer(list, { type: "reorder", id: "a", targetId: "missing" })).toBe(list);
  });

  it("honours the block cap", () => {
    const full = Array.from({ length: NOTE_LIMITS.blocksMax }, (_, i) =>
      heading(`k${i}`)
    ) as BlockInstance[];
    expect(studioReducer(full, { type: "add", block: a })).toBe(full);
    const almost = full.slice(1);
    expect(
      studioReducer(almost, { type: "insertMany", blocks: [a, b] })
    ).toHaveLength(NOTE_LIMITS.blocksMax);
  });
});

describe("nested container ops", () => {
  const leaf = (id: string) => heading(id) as BlockInstance;
  const parent = (id: string, children: BlockInstance[]): BlockInstance => ({
    id,
    type: "columns",
    props: { count: 2 },
    children,
  });
  const childIds = (blocks: BlockInstance[], id: string) =>
    blocks.find((block) => block.id === id)?.children?.map((c) => c.id);

  it("updates, removes and moves nested children", () => {
    const list = [parent("p", [leaf("x"), leaf("y")])];
    const edited = { ...leaf("y"), props: { level: 1, text: "New" } };
    const updated = studioReducer(list, { type: "update", block: edited });
    expect(updated[0].children?.[1]).toBe(edited);
    expect(
      childIds(studioReducer(list, { type: "move", id: "y", direction: -1 }), "p")
    ).toEqual(["y", "x"]);
    expect(studioReducer(list, { type: "move", id: "x", direction: -1 })).toBe(list);
    expect(
      childIds(studioReducer(list, { type: "remove", id: "x" }), "p")
    ).toEqual(["y"]);
  });

  it("adds a child into a parent (including afterId) and honours childrenMax", () => {
    const list = [parent("p", [])];
    const added = studioReducer(list, {
      type: "add",
      block: leaf("x"),
      parentId: "p",
    });
    expect(childIds(added, "p")).toEqual(["x"]);
    const withSecond = studioReducer(added, {
      type: "add",
      block: leaf("y"),
      parentId: "p",
    });
    const insertedBetween = studioReducer(withSecond, {
      type: "add",
      block: leaf("m"),
      parentId: "p",
      afterId: "x",
    });
    expect(childIds(insertedBetween, "p")).toEqual(["x", "m", "y"]);
    const full = [
      parent(
        "p",
        Array.from({ length: BLOCK_NESTING.childrenMax }, (_, i) => leaf(`c${i}`))
      ),
    ];
    expect(
      studioReducer(full, { type: "add", block: leaf("z"), parentId: "p" })
    ).toBe(full);
    expect(
      studioReducer(list, { type: "add", block: leaf("z"), parentId: "nope" })
    ).toBe(list);
  });
});

const canvasProps = {
  selectedId: null,
  onSelectChange: () => undefined,
  onInspect: () => undefined,
  onOpenAi: () => undefined,
  dispatch: () => undefined,
};

describe("block canvas", () => {
  it("renders blocks as live previews and outlines selected blocks without swapping to a form", () => {
    const markup = renderWithIntl(
      createElement(BlockCanvas, {
        ...canvasProps,
        selectedId: "top",
        blocks: [
          heading("top") as BlockInstance,
          {
            id: "d",
            type: "arrow_flow",
            props: { nodes: [{ label: "One" }, { label: "Two" }] },
          },
        ],
      })
    );
    expect(markup).toContain('data-selected="true"');
    expect(markup).not.toContain("<form");
    expect(markup).not.toContain("Heading text");
    expect(markup).not.toContain(enMessages.BlockEditor.diagramCaption);
    expect(markup).toContain(enMessages.Studio.slashPrompt);
    expect(markup).toContain(enMessages.Studio.addBlock);
  });

  it("renders child editors with a single empty hint when empty", () => {
    const emptyMarkup = renderWithIntl(
      createElement(ChildBlocks, {
        block: { id: "p", type: "toggle", props: { summary: "More" } },
        dispatch: () => undefined,
      })
    );
    expect(emptyMarkup).toContain(enMessages.Studio.childBlocksEmpty);
    expect(emptyMarkup).toContain(enMessages.Studio.addChildBlockAria);

    const populatedMarkup = renderWithIntl(
      createElement(ChildBlocks, {
        block: {
          id: "p",
          type: "columns",
          props: { count: 2 },
          children: [heading("kid") as BlockInstance],
        },
        dispatch: () => undefined,
      })
    );
    expect(populatedMarkup).not.toContain(enMessages.Studio.childBlocksEmpty);
    expect(populatedMarkup).toContain("Heading text");
  });

  it("invites the owner to start with AI and slash insert when empty", () => {
    const markup = renderWithIntl(
      createElement(BlockCanvas, { ...canvasProps, blocks: [] })
    );
    expect(markup).toContain(enMessages.Studio.canvasEmptyTitle);
    expect(markup).toContain(enMessages.Studio.canvasEmptyAiAction);
    expect(markup).toContain(enMessages.Studio.slashPrompt);
  });
});

describe("block editors", () => {
  it("every registered block exposes an editor that renders fields", () => {
    for (const definition of blockRegistry.list()) {
      const { editor } = definition;
      expect(editor, definition.type).toBeDefined();
      const block = createDefaultBlock(blockRegistry, definition.type);
      if (!editor || !block) continue;
      const markup = renderWithIntl(
        createElement(editor, { block, onChange: () => undefined })
      );
      expect(markup, definition.type).toContain("<label");
    }
  });

  it("commits only props the block schema accepts", () => {
    const changes: unknown[] = [];
    const block = heading("a") as BlockInstance<{ level: 1 | 2 | 3; text: string }>;
    const tryChange = createTryChange(block, headingPropsSchema, (next) =>
      changes.push(next)
    );
    expect(tryChange({ level: 2, text: "" })).toBe(false);
    expect(tryChange({ level: 9, text: "x" })).toBe(false);
    expect(changes).toHaveLength(0);
    expect(tryChange({ level: 3, text: "Ok" })).toBe(true);
    expect(changes).toEqual([
      { ...block, props: { level: 3, text: "Ok" } },
    ]);
  });

  it("withOptional drops an emptied optional key", () => {
    expect(withOptional({ a: "1", b: "2" }, "b", "")).toEqual({ a: "1" });
    expect(withOptional({ a: "1", b: "2" }, "b", "z")).toEqual({
      a: "1",
      b: "z",
    });
  });
});

describe("slug follows title until edited", () => {
  it("rewrites the slug from the title while untouched", () => {
    expect(nextSlug("Hello World", "", false)).toBe("hello-world");
    expect(nextSlug("Hello World!", "hello-world", false)).toBe("hello-world");
  });

  it("keeps a touched slug", () => {
    expect(nextSlug("Another Title", "custom", true)).toBe("custom");
  });
});

describe("insertFolderOption", () => {
  const options = [
    { id: "a", title: "A", depth: 0 },
    { id: "a1", title: "A1", depth: 1 },
    { id: "b", title: "B", depth: 0 },
  ];

  it("appends a root folder at depth 0", () => {
    expect(
      insertFolderOption(options, { id: "c", title: "C", parentId: null }).at(-1)
    ).toEqual({ id: "c", title: "C", depth: 0 });
  });

  it("places a child after its parent's subtree, one level deeper", () => {
    const next = insertFolderOption(options, {
      id: "a2",
      title: "A2",
      parentId: "a",
    });
    expect(next.map((option) => option.id)).toEqual(["a", "a1", "a2", "b"]);
    expect(next[2].depth).toBe(1);
  });
});

describe("note meta draft", () => {
  it("joins tags so parseTags round-trips them", () => {
    expect(parseTags(joinTags(["dns", "udp"]))).toEqual(["dns", "udp"]);
  });

  it("parses comma separated tags and maps the folder sentinel", () => {
    expect(parseTags(" a, b ,, c ")).toEqual(["a", "b", "c"]);
    const input = toMetaInput({
      title: "T",
      slug: "t",
      slugTouched: false,
      topic: "Topic",
      tags: "x, y",
      folderId: "none",
      published: true,
    });
    expect(input).toEqual({
      title: "T",
      slug: "t",
      topic: "Topic",
      tags: ["x", "y"],
      folderId: null,
      published: true,
    });
    expect(parseNoteMeta(input)).not.toBeNull();
  });

  it("round-trips a stored note and treats its slug as edited", () => {
    const draft = metaFromNote({
      title: "T",
      slug: "t",
      topic: "Topic",
      tags: ["x", "y"],
      folderId: FOLDER_ID,
      status: "published",
    });
    expect(draft).toMatchObject({
      tags: "x, y",
      folderId: FOLDER_ID,
      published: true,
      slugTouched: true,
    });
  });
});

describe("admin note path", () => {
  it("builds the studio route for a note id", () => {
    expect(getAdminNotePath(NOTE_ID)).toBe(`/admin/notes/${NOTE_ID}`);
  });
});

describe("AI Assist response handling", () => {
  it("maps every endpoint error code to an existing Studio message", () => {
    for (const code of Object.keys(AI_FORMAT_ERRORS)) {
      const key = AI_FORMAT_ERROR_KEYS[code as keyof typeof AI_FORMAT_ERRORS];
      expect(enMessages.Studio, code).toHaveProperty(key);
    }
    expect(mapAiFormatError("nope")).toBe("aiErrorUnknown");
    expect(mapAiFormatError("aiUnavailable")).toBe("aiErrorAiUnavailable");
  });

  it("parses a blocks payload and rejects malformed ones", () => {
    const ok = parseAiFormatResponse({ blocks: [heading("a", "ai")] });
    expect(ok.ok && ok.blocks).toHaveLength(1);
    expect(parseAiFormatResponse({ error: "aiUnavailable" })).toEqual({
      ok: false,
      error: "aiErrorAiUnavailable",
    });
    expect(parseAiFormatResponse({ blocks: "x" })).toEqual({
      ok: false,
      error: "aiErrorUnknown",
    });
    expect(parseAiFormatResponse(null)).toEqual({
      ok: false,
      error: "aiErrorUnknown",
    });
  });

  it("keeps valid meta suggestions and drops malformed ones", () => {
    const withMeta = parseAiFormatResponse({
      blocks: [heading("a", "ai")],
      meta: { topic: "Networking", tags: ["dns", "dns", "udp"] },
    });
    expect(withMeta.ok && withMeta.meta).toEqual({
      topic: "Networking",
      tags: ["dns", "udp"],
    });
    const badMeta = parseAiFormatResponse({
      blocks: [heading("a", "ai")],
      meta: { topic: 42 },
    });
    expect(badMeta.ok).toBe(true);
    expect(badMeta.ok && badMeta.meta).toBeUndefined();
  });

  it("reads partial-result counts and the failed text", () => {
    const partial = parseAiFormatResponse({
      blocks: [heading("a", "ai")],
      dropped: 2,
      failedParts: 1,
      totalParts: 3,
      failedText: "part two",
    });
    expect(partial).toMatchObject({
      ok: true,
      dropped: 2,
      failedParts: 1,
      totalParts: 3,
      failedText: "part two",
    });
    const clean = parseAiFormatResponse({
      blocks: [heading("a", "ai")],
      dropped: -1,
      failedText: "ignored",
    });
    expect(clean).toMatchObject({
      dropped: 0,
      failedParts: 0,
      totalParts: 1,
      failedText: "",
    });
  });
});

describe("rich span serialization and diagram geometry", () => {
  it("merges adjacent matching spans and escapes HTML", () => {
    const merged = mergeAdjacentSpans([
      { text: "Hello " },
      { text: '<script> & "test"' },
      { text: "key", emphasis: "highlight" },
      { text: "" },
    ]);
    expect(merged).toEqual([
      { text: 'Hello <script> & "test"' },
      { text: "key", emphasis: "highlight" },
    ]);
    const html = spansToEditableHtml(merged);
    expect(html).toContain("<mark");
    expect(html).toContain("&lt;script&gt; &amp; &quot;test&quot;");
    expect(html).not.toContain("<script>");
  });

  it("serializes DOM-like nodes including BR, DIV, and P line breaks into spans", () => {
    const spans = serializeNodesToSpans([
      { nodeType: 3, nodeName: "#text", textContent: "Ask " },
      {
        nodeType: 1,
        nodeName: "MARK",
        textContent: "root",
        childNodes: [{ nodeType: 3, nodeName: "#text", textContent: "root" }],
      },
      { nodeType: 1, nodeName: "BR", textContent: null },
      {
        nodeType: 1,
        nodeName: "DIV",
        textContent: "next",
        childNodes: [
          {
            nodeType: 1,
            nodeName: "STRONG",
            textContent: "next",
            childNodes: [{ nodeType: 3, nodeName: "#text", textContent: "next" }],
          },
        ],
      },
      {
        nodeType: 1,
        nodeName: "P",
        textContent: "end",
        childNodes: [{ nodeType: 3, nodeName: "#text", textContent: "end" }],
      },
    ]);
    expect(spans).toEqual([
      { text: "Ask " },
      { text: "root", emphasis: "highlight" },
      { text: "\n" },
      { text: "next", emphasis: "bold" },
      { text: "\nend" },
    ]);
  });

  it("builds diagram geometry and renders EditableDiagram with rename and + controls", () => {
    const nodes = [{ label: "Query" }, { label: "Answer" }];
    const geo = buildDiagramGeometry(nodes);
    expect(geo.positioned).toHaveLength(2);
    expect(geo.viewWidth).toBeGreaterThan(0);

    const markup = renderWithIntl(
      createElement(EditableDiagram, {
        block: {
          id: "d1",
          type: "arrow_flow",
          props: { caption: "Flow", nodes },
        },
        selected: true,
        onSelect: () => undefined,
        onChange: () => undefined,
      })
    );
    expect(markup).toContain(
      enMessages.Studio.diagramRenameNodeAria.replace("{label}", "Query")
    );
    expect(markup).toContain(
      enMessages.Studio.diagramAddNodeAfterAria.replace("{label}", "Answer")
    );
  });
});

describe("studio top bar, slash menu, inspector, and AI panel", () => {
  it("renders compact top bar with save status icon, publish switch, and overflow menu", () => {
    const markup = renderWithIntl(
      createElement(
        TooltipProvider,
        null,
        createElement(StudioTopBar, {
          folderLabel: "Networking",
          status: "dirty",
          published: false,
          onPublishedChange: () => undefined,
          onToggleAi: () => undefined,
          onOpenSettings: () => undefined,
          onSave: () => undefined,
        })
      )
    );
    expect(markup).toContain(enMessages.Studio.unsaved);
    expect(markup).toContain(enMessages.Studio.publishSwitchAria);
    expect(markup).toContain(enMessages.Studio.moreActionsAria);
    expect(markup).not.toContain(enMessages.Studio.saveAction);
  });

  it("renders slash menu with one-word labels and filters cleanly", () => {
    const markup = renderWithIntl(
      createElement(SlashMenu, {
        query: "flow",
        onSelect: () => undefined,
        onClose: () => undefined,
      })
    );
    expect(markup).toContain(enMessages.Studio.slashArrowFlow);
    expect(markup).not.toContain(enMessages.Studio.slashHeading);
  });

  it("renders AI panel with one empty line, 3 chips, and 1-line reply summary", () => {
    const emptyMarkup = renderWithIntl(
      createElement(
        TooltipProvider,
        null,
        createElement(AiChatPanel, {
          messages: [],
          input: "",
          onInputChange: () => undefined,
          onSend: () => undefined,
          onRetry: () => undefined,
          isPending: false,
          undoableId: null,
          onUndo: () => undefined,
          onClose: () => undefined,
        })
      )
    );
    expect(emptyMarkup).toContain(enMessages.Studio.aiPanelEmpty);
    expect(emptyMarkup).toContain(enMessages.Studio.aiChipOne);
    expect(emptyMarkup).toContain(enMessages.Studio.aiChipTwo);
    expect(emptyMarkup).toContain(enMessages.Studio.aiChipThree);
    expect(emptyMarkup).not.toContain(enMessages.Studio.aiSendHint);

    const replyMarkup = renderWithIntl(
      createElement(
        TooltipProvider,
        null,
        createElement(AiChatPanel, {
          messages: [
            {
              id: "m1",
              role: "assistant",
              status: "done",
              undone: false,
              added: 3,
              dropped: 0,
              topic: "DNS",
              tags: ["dns"],
              invalid: 0,
              failedParts: 1,
              totalParts: 2,
              failedText: "retry part",
            },
          ],
          input: "",
          onInputChange: () => undefined,
          onSend: () => undefined,
          onRetry: () => undefined,
          isPending: false,
          undoableId: "m1",
          onUndo: () => undefined,
          onClose: () => undefined,
        })
      )
    );
    expect(replyMarkup).toContain("Added 3 blocks");
    expect(replyMarkup).toContain(enMessages.Studio.aiUndo);
    expect(replyMarkup).toContain(enMessages.Studio.aiDetails);
    expect(replyMarkup).toContain(enMessages.Studio.aiRetryParts);
    expect(replyMarkup).not.toContain("Topic set to DNS.");
  });

  it("renders inspector sheet cleanly when closed and when inspecting a block", () => {
    const closed = renderWithIntl(
      createElement(BlockInspectorSheet, {
        block: null,
        onClose: () => undefined,
        dispatch: () => undefined,
      })
    );
    expect(closed).toBe("");

    const body = renderWithIntl(
      createElement(BlockInspectorBody, {
        block: {
          id: "c1",
          type: "code",
          props: { code: "const x = 1;", language: "ts" },
        },
        onDelete: () => undefined,
        dispatch: () => undefined,
      })
    );
    expect(body).toContain(enMessages.BlockEditor.codeLanguage);
    expect(body).toContain(enMessages.Studio.inspectorDeleteBlock);
  });
});
