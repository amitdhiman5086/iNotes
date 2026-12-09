import { describe, expect, it } from "vitest";
import { insertOwnerFolder } from "@/features/folders/mutations";
import { setOwnerNoteStatus } from "@/features/notes/mutations";
import { createStubClient } from "./supabase-fetch-stub";

const OWNER = "11111111-1111-4111-8111-111111111111";
const ID = "22222222-2222-4222-8222-222222222222";

describe("insertOwnerFolder", () => {
  const folder = {
    title: "Series",
    slug: "series",
    parentId: null,
    position: 1,
    published: false,
  };

  it("inserts with the given owner_id and a draft status", async () => {
    const { client, calls } = createStubClient([
      { status: 201, body: [{ id: ID }] },
    ]);
    expect(await insertOwnerFolder(client, OWNER, folder)).toEqual({
      ok: true,
      data: { id: ID },
    });
    expect(calls[0].method).toBe("POST");
    expect(calls[0].body).toEqual({
      owner_id: OWNER,
      title: "Series",
      slug: "series",
      parent_id: null,
      position: 1,
      status: "draft",
    });
  });

  it("maps a unique violation to slugTaken", async () => {
    const { client } = createStubClient([
      { status: 409, body: { code: "23505", message: "dup" } },
    ]);
    expect(await insertOwnerFolder(client, OWNER, folder)).toEqual({
      ok: false,
      error: "slugTaken",
    });
  });
});

describe("setOwnerNoteStatus", () => {
  it("publishes with published_at, filtered by id and owner_id", async () => {
    const { client, calls } = createStubClient([{ body: [{ id: ID }] }]);
    expect(await setOwnerNoteStatus(client, OWNER, ID, true)).toEqual({
      ok: true,
      data: undefined,
    });
    expect(calls[0].method).toBe("PATCH");
    expect(calls[0].url.searchParams.get("id")).toBe(`eq.${ID}`);
    expect(calls[0].url.searchParams.get("owner_id")).toBe(`eq.${OWNER}`);
    expect(calls[0].body).toMatchObject({ status: "published" });
    expect(calls[0].body).toHaveProperty("published_at");
  });

  it("unpublishes by sending draft only", async () => {
    const { client, calls } = createStubClient([{ body: [{ id: ID }] }]);
    await setOwnerNoteStatus(client, OWNER, ID, false);
    expect(calls[0].body).toEqual({ status: "draft" });
  });

  it("returns notFound when no row matches", async () => {
    const { client } = createStubClient([{ body: [] }]);
    expect(await setOwnerNoteStatus(client, OWNER, ID, true)).toEqual({
      ok: false,
      error: "notFound",
    });
  });
});
