import { createElement } from "react";
import { QueryClient } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/admin/folders/route";
import { PUBLIC_CACHE_TAGS, ROUTES } from "@/config/constants";
import { folderKeys, noteKeys } from "@/config/query-keys";
import { ownerFoldersQuery } from "@/features/folders/owner-query";
import { useInvalidateFolders } from "@/features/folders/use-invalidate-folders";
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
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => Response.json([]));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("folder read cache", () => {
  it("serves a repeat owner read from cache", async () => {
    const client = getQueryClient();
    await client.fetchQuery(ownerFoldersQuery(OWNER));
    await client.fetchQuery(ownerFoldersQuery(OWNER));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(ROUTES.apiAdminFolders);
  });

  it("tags anonymous folder reads", async () => {
    await publicFetch("http://supabase.test/rest/v1/folders?select=id");

    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      cache: "force-cache",
      next: { tags: [PUBLIC_CACHE_TAGS.folders] },
    });
  });

  it("invalidates folder list and detail keys but not note keys", async () => {
    const client = new QueryClient();
    const keys = [
      folderKeys.owner.list(OWNER),
      folderKeys.owner.detail(OWNER, "f1"),
      folderKeys.published.list(),
      folderKeys.published.detail("series"),
    ];
    const noteKey = noteKeys.owner.list(OWNER);
    for (const key of [...keys, noteKey]) client.setQueryData(key, []);

    const captured: { invalidate?: () => Promise<void> } = {};
    renderWithIntl(
      createElement(function Capture() {
        captured.invalidate = useInvalidateFolders();
        return null;
      }),
      client
    );
    await captured.invalidate?.();

    expect(keys.map((key) => client.getQueryState(key)?.isInvalidated)).toEqual(
      keys.map(() => true)
    );
    expect(client.getQueryState(noteKey)?.isInvalidated).toBe(false);
  });
});

describe("GET /api/admin/folders", () => {
  it("rejects a signed-out request", async () => {
    getOwnerSession.mockResolvedValue(null);
    expect((await GET()).status).toBe(401);
  });

  it("returns only the owner's folders", async () => {
    const { client, requests } = createStubClient([{ body: [] }]);
    getOwnerSession.mockResolvedValue({
      supabase: client,
      user: { id: OWNER },
    });
    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(requests[0].searchParams.get("owner_id")).toBe(`eq.${OWNER}`);
  });
});
