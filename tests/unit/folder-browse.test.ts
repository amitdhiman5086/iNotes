import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import enMessages from "../../messages/en.json";
import { DEFAULT_LOCALE, ROUTES, getFolderPath } from "@/config/constants";
import { FolderBreadcrumbs } from "@/features/folders/components/folder-breadcrumbs";
import { NoteReader } from "@/features/notes/components/note-reader";
import { FolderBrowseView } from "@/features/folders/components/folder-browse-view";
import {
  filterReachableNotes,
  getFolderTrail,
  indexReachableFolders,
  resolveFolderBySlug,
} from "@/features/folders/browse";
import type { FolderRecord } from "@/features/folders/types";

function folder(overrides: Partial<FolderRecord>): FolderRecord {
  return {
    id: "f",
    ownerId: "o",
    parentId: null,
    slug: "f",
    title: "F",
    description: null,
    position: 0,
    status: "published",
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z",
    ...overrides,
  };
}

const SERIES = folder({ id: "s", slug: "backend", title: "Backend" });
const CH_B = folder({ id: "c2", slug: "ch-b", title: "B", parentId: "s", position: 2 });
const CH_A = folder({ id: "c1", slug: "ch-a", title: "A", parentId: "s", position: 1 });

describe("folder browse helpers", () => {
  it("builds a root-to-leaf trail for a chapter", () => {
    const reachable = indexReachableFolders([SERIES, CH_A]);
    expect(getFolderTrail(reachable, "c1")?.map((f) => f.slug)).toEqual([
      "backend",
      "ch-a",
    ]);
  });

  it("treats folders under a draft or missing ancestor as unreachable", () => {
    const draft = folder({ id: "d", slug: "d", status: "draft" });
    const under = folder({ id: "u", slug: "u", parentId: "d" });
    const orphan = folder({ id: "x", slug: "x", parentId: "gone" });
    const reachable = indexReachableFolders([draft, under, orphan, SERIES]);
    expect([...reachable.keys()]).toEqual(["s"]);
    expect(resolveFolderBySlug([draft, under], "u")).toBeNull();
  });

  it("returns null for cycles", () => {
    const a = folder({ id: "a", slug: "a", parentId: "b" });
    const b = folder({ id: "b", slug: "b", parentId: "a" });
    expect(indexReachableFolders([a, b]).size).toBe(0);
  });

  it("resolves a folder by slug with ordered children", () => {
    const resolved = resolveFolderBySlug([CH_B, CH_A, SERIES], "backend");
    expect(resolved?.trail.map((f) => f.slug)).toEqual(["backend"]);
    expect(resolved?.children.map((f) => f.slug)).toEqual(["ch-a", "ch-b"]);
    expect(resolveFolderBySlug([SERIES], "missing")).toBeNull();
  });

  it("keeps notes with no folder or a reachable folder", () => {
    const reachable = indexReachableFolders([SERIES]);
    const notes = [
      { id: "1", folderId: null },
      { id: "2", folderId: "s" },
      { id: "3", folderId: "hidden" },
    ];
    expect(filterReachableNotes(notes, reachable).map((n) => n.id)).toEqual([
      "1",
      "2",
    ]);
  });
});

function renderWithIntl(element: React.ReactElement) {
  const providerProps: React.ComponentProps<typeof NextIntlClientProvider> = {
    locale: DEFAULT_LOCALE,
    messages: enMessages,
    timeZone: "UTC",
    children: element,
  };
  return renderToStaticMarkup(
    createElement(NextIntlClientProvider, providerProps)
  );
}

const NOW = "2026-12-10T10:00:00Z";

describe("FolderBreadcrumbs", () => {
  it("links ancestors and renders the current folder as plain text", () => {
    const html = renderWithIntl(
      createElement(FolderBreadcrumbs, { trail: [SERIES, CH_A] })
    );
    expect(html).toContain(`aria-label="${enMessages.Folders.breadcrumbAria}"`);
    expect(html).toContain(`href="${ROUTES.home}"`);
    expect(html).toContain(`href="${getFolderPath("backend")}"`);
    expect(html).not.toContain(`href="${getFolderPath("ch-a")}"`);
    expect(html).toContain('aria-current="page"');
  });
});

describe("FolderBrowseView", () => {
  it("links chapters for a root folder without a Series eyebrow", () => {
    const html = renderWithIntl(
      createElement(FolderBrowseView, {
        trail: [SERIES],
        chapters: [CH_A],
        notes: [],
        now: NOW,
      })
    );
    expect(html).not.toContain("Series");
    expect(html).toContain(`href="${getFolderPath("ch-a")}"`);
  });

  it("shows the sketch empty state with a way back for an empty chapter", () => {
    const html = renderWithIntl(
      createElement(FolderBrowseView, {
        trail: [SERIES, CH_A],
        chapters: [],
        notes: [],
        now: NOW,
      })
    );
    expect(html).not.toContain("Chapter<");
    expect(html).toContain(`href="${ROUTES.home}"`);
    expect(html).toContain(enMessages.Folders.emptyTitle);
  });
});

describe("NoteReader series bar", () => {
  it("links back to the series and renders an ISO date", () => {
    const html = renderWithIntl(
      createElement(NoteReader, {
        note: {
          slug: "n",
          title: "My Note",
          topic: "T",
          tags: [],
          updatedAt: "2026-12-05T10:00:00Z",
          blocks: [],
        },
        trail: [SERIES, CH_A],
      })
    );
    expect(html).toContain(`href="${getFolderPath("ch-a")}"`);
    expect(html).toContain(">2026-12-05<");
  });
});

describe("NoteReader series navigation", () => {
  const neighbor = (slug: string, title: string) => ({
    id: slug,
    ownerId: "o",
    folderId: "c",
    slug,
    title,
    topic: "T",
    tags: [],
    status: "published" as const,
    position: 0,
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z",
    publishedAt: null,
  });
  const note = {
    slug: "n",
    title: "My Note",
    topic: "T",
    tags: [],
    updatedAt: "2026-12-05T10:00:00Z",
    blocks: [],
  };

  it("renders previous and next cards linking to sibling notes", () => {
    const html = renderWithIntl(
      createElement(NoteReader, {
        note,
        neighbors: { previous: neighbor("p", "Earlier"), next: neighbor("x", "Later") },
      })
    );
    expect(html).toContain('href="/notes/p"');
    expect(html).toContain('href="/notes/x"');
    expect(html).toContain("Earlier");
    expect(html).toContain("Later");
  });

  it("renders no series navigation without siblings", () => {
    const html = renderWithIntl(createElement(NoteReader, { note }));
    expect(html).not.toContain(enMessages.NoteReader.seriesNavAria);
  });
});
