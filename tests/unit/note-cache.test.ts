import { createElement } from "react";
import { QueryClient } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/admin/notes/route";
import {
  PUBLIC_CACHE_REVALIDATE_SECONDS,
  PUBLIC_CACHE_TAGS,
  ROUTES,
} from "@/config/constants";
import { noteKeys } from "@/config/query-keys";
import { ownerNotesQuery } from "@/features/notes/owner-query";
import { useInvalidateNotes } from "@/features/notes/use-invalidate-notes";
import { getQueryClient } from "@/lib/query-client";
import { publicFetch } from "@/lib/supabase/public-fetch";
import { renderWithIntl } from "./admin-login-helper";
import { createStubClient } from "./supabase-fetch-stub";

const { getOwnerSession } = vi.hoisted(() => ({ getOwnerSession: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ getOwnerSession }));
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@/features/folders/actions", () => ({}));
vi.mock("@/features/notes/actions", () => ({}));
vi.mock("@/features/admin/actions/seed-starter", () => ({}));

const OWNER = "11111111-1111-4111-8111-111111111111";
const REST = "http://supabase.test/rest/v1";
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => Response.json([]));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ownerNotesQuery", () => {
  it("serves a repeat read from cache", async () => {
    const client = getQueryClient();
    await client.fetchQuery(ownerNotesQuery(OWNER));
    await client.fetchQuery(ownerNotesQuery(OWNER));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(ROUTES.apiAdminNotes);
  });

  it("rejects on an error response so the failure is not cached", async () => {
    fetchMock.mockImplementation(async () =>
      Response.json({ error: "unauthorized" }, { status: 401 })
    );
    const client = new QueryClient();
    await expect(
      client.fetchQuery({ ...ownerNotesQuery(OWNER), retry: false })
    ).rejects.toThrow("401");
    expect(client.getQueryData(noteKeys.owner.list(OWNER))).toBeUndefined();
  });
});

describe("useInvalidateNotes", () => {
  it("invalidates list and detail keys", async () => {
    const client = new QueryClient();
    const keys = [
      noteKeys.owner.list(OWNER),
      noteKeys.owner.detail(OWNER, "n1"),
      noteKeys.published.list(),
      noteKeys.published.detail("note"),
    ];
    for (const key of keys) client.setQueryData(key, []);

    const captured: { invalidate?: () => Promise<void> } = {};
    renderWithIntl(
      createElement(function Capture() {
        captured.invalidate = useInvalidateNotes();
        return null;
      }),
      client
    );
    await captured.invalidate?.();

    expect(keys.map((key) => client.getQueryState(key)?.isInvalidated)).toEqual(
      keys.map(() => true)
    );
  });
});

describe("publicFetch", () => {
  it("caches and tags anonymous note reads", async () => {
    await publicFetch(`${REST}/notes?select=id`, { method: "GET" });

    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      cache: "force-cache",
      next: {
        revalidate: PUBLIC_CACHE_REVALIDATE_SECONDS,
        tags: [PUBLIC_CACHE_TAGS.notes],
      },
    });
  });

  it("leaves writes and unknown tables uncached", async () => {
    await publicFetch(`${REST}/notes`, { method: "POST" });
    await publicFetch(`${REST}/other`, { method: "GET" });

    for (const [, init] of fetchMock.mock.calls) {
      expect(init).not.toHaveProperty("next");
      expect(init).not.toHaveProperty("cache");
    }
  });
});

describe("GET /api/admin/notes", () => {
  it("rejects a signed-out request", async () => {
    getOwnerSession.mockResolvedValue(null);
    const response = await GET();
    expect(response.status).toBe(401);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  it("returns only the owner's notes and forbids shared caching", async () => {
    const { client, requests } = createStubClient([{ body: [] }]);
    getOwnerSession.mockResolvedValue({
      supabase: client,
      user: { id: OWNER },
    });
    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([]);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(requests[0].searchParams.get("owner_id")).toBe(`eq.${OWNER}`);
  });

  it("returns 500 when the read fails", async () => {
    const { client } = createStubClient([
      { status: 404, body: { message: "missing" } },
    ]);
    getOwnerSession.mockResolvedValue({
      supabase: client,
      user: { id: OWNER },
    });
    expect((await GET()).status).toBe(500);
  });
});
