import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const sql = readFileSync(
  join(
    process.cwd(),
    "supabase/migrations/20261209000002_add_note_blocks_and_image_storage.sql"
  ),
  "utf8"
);

const body = sql
  .split("\n")
  .filter((line) => !line.trimStart().startsWith("--"))
  .join("\n");

describe("notes blocks + note-images migration", () => {
  it("adds array-checked blocks column and defaults content_md without dropping it", () => {
    expect(sql).toContain("-- Rollback:");
    expect(body).toContain(
      "add column if not exists blocks jsonb not null default '[]'::jsonb"
    );
    expect(body).toContain("jsonb_typeof(blocks) = 'array'");
    expect(body).toContain("alter column content_md set default ''");
    expect(body).not.toContain("drop column");
  });

  it("creates the note-images bucket with four authenticated owner-scoped policies", () => {
    expect(body).toContain("'note-images'");
    expect(body).toContain(
      "(storage.foldername(name))[1] = (select auth.uid())::text"
    );
    expect(body.match(/create policy/g)).toHaveLength(4);
    expect(body.match(/on storage\.objects/g)).toHaveLength(4);
    expect(body.match(/to authenticated/g)).toHaveLength(4);
    expect(body).not.toMatch(/to (anon|public)/);
  });

  it("documents a full rollback", () => {
    const rollback = sql
      .split("\n")
      .filter((line) => line.trimStart().startsWith("--"))
      .join("\n");
    expect(rollback.match(/drop policy if exists/g)).toHaveLength(4);
    expect(rollback).toContain("delete from storage.buckets");
    expect(rollback).toContain("Storage API");
  });
});
