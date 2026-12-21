import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import enMessages from "../../messages/en.json";
import { renderWithIntl } from "./admin-login-helper";
import { AdminDrawer } from "@/features/admin/components/admin-drawer";
import { buildAdminDrawerGroups } from "@/features/admin/drawer-groups";
import { formatRelativeTime } from "@/features/notes/format";
import type { FolderRecord } from "@/features/folders/types";
import type { NoteSummary } from "@/features/notes/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/features/folders/actions", () => ({
  createFolder: vi.fn(),
  updateFolder: vi.fn(),
  deleteFolder: vi.fn(),
}));
vi.mock("@/features/notes/actions", () => ({
  setNotePublished: vi.fn(),
  moveNoteToFolder: vi.fn(),
  deleteNote: vi.fn(),
}));
vi.mock("@/features/admin/actions/seed-starter", () => ({
  seedStarterContent: vi.fn(),
}));

function makeFolder(overrides: Partial<FolderRecord> = {}): FolderRecord {
  return {
    id: "f-1",
    ownerId: "owner-1",
    parentId: null,
    slug: "series",
    title: "Series",
    description: null,
    position: 0,
    status: "published",
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    ...overrides,
  };
}

function makeNote(overrides: Partial<NoteSummary> = {}): NoteSummary {
  return {
    id: "n-1",
    ownerId: "owner-1",
    folderId: null,
    slug: "note-1",
    title: "Note One",
    topic: "General",
    tags: [],
    status: "draft",
    position: 0,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-10T10:00:00.000Z",
    publishedAt: null,
    ...overrides,
  };
}

describe("formatRelativeTime", () => {
  const now = Date.parse("2026-12-10T12:00:00.000Z");

  it("formats recent, hour, day, and invalid timestamps", () => {
    expect(formatRelativeTime("2026-12-10T11:59:30.000Z", now)).toBe("now");
    expect(formatRelativeTime("2026-12-10T10:00:00.000Z", now)).toBe(
      "2 hr. ago"
    );
    expect(formatRelativeTime("2026-12-09T12:00:00.000Z", now)).toBe(
      "yesterday"
    );
    expect(formatRelativeTime("not-a-date", now)).toBe("not-a-date");
  });
});

describe("buildAdminDrawerGroups", () => {
  it("groups notes under ordered folder tree and collects unfiled notes", () => {
    const series = makeFolder({ id: "f-series", title: "AI Systems", position: 0 });
    const chapter = makeFolder({
      id: "f-chapter",
      parentId: "f-series",
      title: "Retrieval",
      position: 0,
    });
    const noteInSeries = makeNote({ id: "n-series", folderId: "f-series" });
    const noteInChapter = makeNote({ id: "n-chapter", folderId: "f-chapter" });
    const unfiledNote = makeNote({ id: "n-unfiled", folderId: null });
    const orphanNote = makeNote({ id: "n-orphan", folderId: "missing" });

    const groups = buildAdminDrawerGroups(
      [unfiledNote, noteInChapter, noteInSeries, orphanNote],
      [chapter, series]
    );

    expect(groups.sections.map((s) => [s.folder.id, s.depth])).toEqual([
      ["f-series", 0],
      ["f-chapter", 1],
    ]);
    expect(groups.sections[0].notes.map((n) => n.id)).toEqual(["n-series"]);
    expect(groups.sections[1].notes.map((n) => n.id)).toEqual(["n-chapter"]);
    expect(groups.sections[0].blockedParentIds).toEqual(
      new Set(["f-series", "f-chapter"])
    );
    expect(groups.unfiled.map((n) => n.id)).toEqual(["n-unfiled", "n-orphan"]);
  });
});

describe("AdminDrawer heading hierarchy and row controls", () => {
  const now = Date.parse("2026-12-10T12:00:00.000Z");

  it("renders h2 series, h3 notes/chapters, and h4 chapter notes without skipping levels", () => {
    const series = makeFolder({ id: "f-series", title: "AI Systems" });
    const chapter = makeFolder({
      id: "f-chapter",
      parentId: "f-series",
      title: "Retrieval",
    });
    const seriesNote = makeNote({
      id: "n-series",
      folderId: "f-series",
      title: "Overview",
    });
    const chapterNote = makeNote({
      id: "n-chapter",
      folderId: "f-chapter",
      title: "Vector Search",
    });
    const unfiledNote = makeNote({
      id: "n-unfiled",
      folderId: null,
      title: "Scratch",
    });

    const html = renderWithIntl(
      createElement(AdminDrawer, {
        notes: [seriesNote, chapterNote, unfiledNote],
        folders: [series, chapter],
        nowMs: now,
      })
    );

    expect(html).toContain("<h2");
    expect(html).toContain(">AI Systems</h2>");
    expect(html).toContain(">Overview</span></a></h3>");
    expect(html).toContain(">Retrieval</h3>");
    expect(html).toContain(">Vector Search</span></a></h4>");
    expect(html).toContain(`>${enMessages.Admin.unfiledGroup}</h2>`);
    expect(html).toContain(">Scratch</span></a></h3>");
  });

  it("omits folderNotesEmpty on parent series with chapters and zero direct notes", () => {
    const series = makeFolder({ id: "f-series", title: "AI Systems" });
    const chapter = makeFolder({
      id: "f-chapter",
      parentId: "f-series",
      title: "Retrieval",
    });
    const chapterNote = makeNote({
      id: "n-chapter",
      folderId: "f-chapter",
      title: "Vector Search",
    });

    const html = renderWithIntl(
      createElement(AdminDrawer, {
        notes: [chapterNote],
        folders: [series, chapter],
        nowMs: now,
      })
    );

    expect(html).not.toContain(enMessages.Admin.folderNotesEmpty);
  });
});
