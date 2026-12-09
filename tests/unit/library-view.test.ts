import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import enMessages from "../../messages/en.json";
import { LibraryView } from "@/features/notes/components/library-view";
import { filterLibraryNotes } from "@/features/notes/components/library-filter-list";
import { ALL_TOPICS_KEY, DEFAULT_LOCALE, ROUTES, getFolderPath, getNotePath } from "@/config/constants";
import type { FolderTreeNode } from "@/features/folders/types";
import type { NoteSummary } from "@/features/notes/types";

function note(overrides: Partial<NoteSummary>): NoteSummary {
  return {
    id: "n",
    ownerId: "o",
    folderId: null,
    slug: "n",
    title: "N",
    topic: "T",
    tags: [],
    status: "published",
    position: 0,
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-05T10:00:00Z",
    publishedAt: "2026-12-05T10:00:00Z",
    ...overrides,
  };
}

const NOTES: NoteSummary[] = [
  note({
    id: "n1",
    slug: "rag-basics",
    title: "RAG Basics",
    topic: "AI Systems",
    tags: ["rag", "vectors"],
  }),
  note({
    id: "n2",
    slug: "kv-cache",
    title: "KV Cache Notes",
    topic: "LLM Internals",
    tags: ["inference"],
    publishedAt: "2026-12-04T10:00:00Z",
  }),
];

const SERIES: FolderTreeNode[] = [
  {
    id: "s1",
    ownerId: "o",
    parentId: null,
    slug: "backend",
    title: "Backend Series",
    description: null,
    position: 0,
    status: "published",
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z",
    children: [],
  },
];

describe("filterLibraryNotes", () => {
  it("returns all notes when ALL_TOPICS_KEY is selected and query is empty", () => {
    expect(filterLibraryNotes(NOTES, "", ALL_TOPICS_KEY)).toHaveLength(2);
  });

  it("filters by topic and search query across title, topic, and tags", () => {
    expect(filterLibraryNotes(NOTES, "", "LLM Internals")).toEqual([NOTES[1]]);
    expect(filterLibraryNotes(NOTES, "vectors", ALL_TOPICS_KEY)).toEqual([NOTES[0]]);
    expect(filterLibraryNotes(NOTES, "inference", "LLM Internals")).toEqual([NOTES[1]]);
    expect(filterLibraryNotes(NOTES, "inference", "AI Systems")).toEqual([]);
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

describe("LibraryView", () => {
  it("renders localized header, topic pills, and note links", () => {
    const html = renderWithIntl(createElement(LibraryView, { notes: NOTES, series: SERIES }));

    expect(html).toContain(enMessages.Common.appName);
    expect(html).toContain(enMessages.Library.tagline);
    expect(html).not.toContain(`href="${ROUTES.admin}"`);
    expect(html).not.toContain(`href="${ROUTES.login}"`);
    expect(html).not.toContain(enMessages.Common.adminDashboard);
    expect(html).toContain(enMessages.Library.allTopics);
    expect(html).toContain(enMessages.Library.searchPlaceholder);
    expect(html).toContain(`href="${getNotePath("rag-basics")}"`);
    expect(html).toContain("RAG Basics");
    expect(html).toContain("2026-12-05");
    expect(html).toContain("2026-12-04");
    expect(html).toContain(`href="${getFolderPath("backend")}"`);
  });

  it("renders search input inside a form and hides admin entry initially", () => {
    const html = renderWithIntl(createElement(LibraryView, { notes: NOTES, series: SERIES }));

    expect(html).toMatch(/<form[^>]*>[\s\S]*<input[^>]*type="search"/);
    expect(html).not.toContain(`href="${ROUTES.admin}"`);
    expect(html).not.toContain(enMessages.Library.adminUnlockedAria);
  });

  it("renders localized empty state when no notes exist", () => {
    const html = renderWithIntl(createElement(LibraryView, { notes: [], series: [] }));

    expect(html).toContain(enMessages.Library.noNotesTitle);
    expect(html).toContain(enMessages.Library.noNotesDescription);
    expect(html).toContain(enMessages.Library.seriesEmptyTitle);
  });
});
