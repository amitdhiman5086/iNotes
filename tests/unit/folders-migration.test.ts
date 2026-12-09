import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const sql = readFileSync(
  join(
    process.cwd(),
    "supabase/migrations/20261209000001_create_folders_and_note_hierarchy.sql"
  ),
  "utf8"
);

describe("folders migration", () => {
  it("declares rollback, folders RLS with five owner/public policies, cycle guard, and notes folder_id/position", () => {
    expect(sql).toContain("-- Rollback:");
    expect(sql).toContain(
      "alter table public.folders enable row level security"
    );
    expect(sql.match(/create policy/g)).toHaveLength(5);
    expect(sql).toContain("(select auth.uid()) = owner_id");
    expect(sql).toContain("folders_parent_not_self");
    expect(sql).toContain("prevent_folder_cycle");
    expect(sql).toContain("add column if not exists folder_id");
    expect(sql).toContain("add column if not exists position");
    expect(sql).not.toContain(
      "drop function if exists public.set_notes_updated_at"
    );
  });
});
