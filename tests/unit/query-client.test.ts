import { hashKey, QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { QUERY_STALE_TIME_MS } from "@/config/constants";
import { folderKeys, noteKeys } from "@/config/query-keys";
import { getQueryClient } from "@/lib/query-client";

describe("query key factory", () => {
  it("returns stable keys for equal inputs", () => {
    expect(noteKeys.published.list({ folderId: "a" })).toEqual(
      noteKeys.published.list({ folderId: "a" })
    );
    expect(folderKeys.owner.detail("owner", "id")).toEqual(
      folderKeys.owner.detail("owner", "id")
    );
  });

  it("returns distinct keys per entity, audience, owner, and filter", () => {
    const keys = [
      noteKeys.published.list(),
      noteKeys.published.list({ folderId: "a" }),
      noteKeys.published.list({ folderId: "b" }),
      noteKeys.published.detail("a"),
      noteKeys.owner.list("a"),
      noteKeys.owner.list("b"),
      noteKeys.owner.detail("a", "a"),
      folderKeys.published.list(),
      folderKeys.published.list({ parentId: "a" }),
      folderKeys.published.detail("a"),
      folderKeys.owner.list("a"),
      folderKeys.owner.detail("a", "a"),
    ];
    expect(new Set(keys.map(hashKey)).size).toBe(keys.length);
  });

  it("invalidates filtered lists by prefix without touching owner keys", async () => {
    const client = new QueryClient();
    const filtered = noteKeys.published.list({ folderId: "a" });
    const owner = noteKeys.owner.list("a");
    client.setQueryData(filtered, []);
    client.setQueryData(owner, []);

    await client.invalidateQueries({ queryKey: noteKeys.published.all });

    expect(client.getQueryState(filtered)?.isInvalidated).toBe(true);
    expect(client.getQueryState(owner)?.isInvalidated).toBe(false);
  });
});

describe("getQueryClient", () => {
  it("applies the shared stale time", () => {
    expect(getQueryClient().getDefaultOptions().queries?.staleTime).toBe(
      QUERY_STALE_TIME_MS
    );
  });

  it("never shares a client between server renders", () => {
    expect(getQueryClient()).not.toBe(getQueryClient());
  });
});
