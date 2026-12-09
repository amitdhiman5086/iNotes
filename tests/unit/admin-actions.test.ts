import { beforeEach, describe, expect, it, vi } from "vitest";
import { toActionError } from "@/features/admin/action-result";
import { revalidatePublicContent } from "@/features/admin/revalidate";
import { setNotePublished } from "@/features/notes/actions";
import {
  createStubClient,
  type StubResponse,
} from "./supabase-fetch-stub";

const { revalidatePath } = vi.hoisted(() => ({ revalidatePath: vi.fn() }));

vi.mock("next/cache", () => ({ revalidatePath }));

beforeEach(() => {
  revalidatePath.mockClear();
});

describe("toActionError", () => {
  it("maps 23505, 23514 and other codes", () => {
    expect(toActionError({ code: "23505" })).toBe("slugTaken");
    expect(toActionError({ code: "23514" })).toBe("cycle");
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
      ["/folders/[slug]", "page"],
      ["/notes/[slug]", "page"],
      ["/admin"],
    ]);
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
