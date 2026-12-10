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

const NOW = "2026-12-10T10:00:00Z";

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
    const html = renderWithIntl(createElement(LibraryView, { notes: NOTES, series: SERIES, now: NOW }));

    expect(html).toContain(enMessages.Common.appName);
    expect(html).toContain(enMessages.Library.tagline);
    expect(html).not.toContain(`href="${ROUTES.admin}"`);
    expect(html).not.toContain(`href="${ROUTES.login}"`);
    expect(html).not.toContain(enMessages.Common.adminDashboard);
    expect(html).toContain(enMessages.Library.allTopics);
    expect(html).toContain(enMessages.Library.searchPlaceholder);
    expect(html).toContain(`href="${getNotePath("rag-basics")}"`);
    expect(html).toContain("RAG Basics");
    expect(html).toContain('dateTime="2026-12-05"');
    expect(html).toContain("5 days ago");
    expect(html).toContain(`href="${getFolderPath("backend")}"`);
  });

  it("renders search input inside a form and hides admin entry initially", () => {
    const html = renderWithIntl(createElement(LibraryView, { notes: NOTES, series: SERIES, now: NOW }));

    expect(html).toMatch(/<form[^>]*>[\s\S]*<input[^>]*type="search"/);
    expect(html).not.toContain(`href="${ROUTES.admin}"`);
    expect(html).not.toContain(enMessages.Library.adminUnlockedAria);
  });

  it("renders localized empty state when no notes exist", () => {
    const html = renderWithIntl(createElement(LibraryView, { notes: [], series: [], now: NOW }));

    expect(html).toContain(enMessages.Library.noNotesTitle);
    expect(html).not.toContain(enMessages.Library.seriesListAria);
    expect(html).not.toContain(enMessages.Library.clearFilters);
  });

  it("shows note counts for series instead of chapter counts", () => {
    const series = [
      { ...SERIES[0], children: [{ ...SERIES[0], id: "c1", slug: "c1", children: [] }] },
    ];
    const notes = [
      note({ id: "a", slug: "a", folderId: "s1" }),
      note({ id: "b", slug: "b", folderId: "c1" }),
    ];
    const html = renderWithIntl(
      createElement(LibraryView, { notes, series, now: NOW })
    );

    expect(html).toContain("2 notes");
    expect(html).not.toContain("chapter");
  });

  it("renders the identity line without a header card and keeps search outside a card", () => {
    const html = renderWithIntl(
      createElement(LibraryView, { notes: NOTES, series: SERIES, now: NOW })
    );

    expect(html).toMatch(/<header class="(?![^"]*border)[^"]*">/);
    expect(html).toMatch(
      /<section aria-label="Filter and search notes" class="(?![^"]*border)[^"]*">/
    );
  });

  it("limits tags to two and shows the overflow count and a static thumbnail", () => {
    const html = renderWithIntl(
      createElement(LibraryView, {
        notes: [
          note({
            id: "t",
            slug: "t",
            tags: ["a", "b", "c", "d"],
            thumbnail: { kind: "arrow_flow", count: 3 },
          }),
        ],
        series: [],
        now: NOW,
      })
    );

    expect(html).toContain("#a");
    expect(html).toContain("#b");
    expect(html).not.toContain("#c");
    expect(html).toContain("+2");
    expect(html).toMatch(/<svg[^>]*aria-hidden="true"[^>]*viewBox="0 0 96 56"|<svg[^>]*viewBox="0 0 96 56"[^>]*aria-hidden="true"/);
    expect(html).not.toContain("<animate");
  });
});
