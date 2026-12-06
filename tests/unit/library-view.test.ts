import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import enMessages from "../../messages/en.json";
import { LibraryView } from "@/features/notes/components/library-view";
import { filterLibraryNotes } from "@/features/notes/components/library-filter-list";
import { ALL_TOPICS_KEY, DEFAULT_LOCALE, ROUTES, getNotePath } from "@/config/constants";
import type { SampleNoteRecord } from "@/data/sample-notes";

const NOTES: SampleNoteRecord[] = [
  {
    id: "n1",
    slug: "rag-basics",
    title: "RAG Basics",
    topic: "AI Systems",
    tags: ["rag", "vectors"],
    status: "published",
    updatedAt: "2026-12-05",
    summary: "Retrieve real chunks before generation.",
    contentMd: "Body",
  },
  {
    id: "n2",
    slug: "kv-cache",
    title: "KV Cache Notes",
    topic: "LLM Internals",
    tags: ["inference"],
    status: "published",
    updatedAt: "2026-12-04",
    summary: "Reuse key and value tensors across tokens.",
    contentMd: "Body",
  },
];

describe("filterLibraryNotes", () => {
  it("returns all notes when ALL_TOPICS_KEY is selected and query is empty", () => {
    expect(filterLibraryNotes(NOTES, "", ALL_TOPICS_KEY)).toHaveLength(2);
  });

  it("filters by topic and search query across title, topic, summary, and tags", () => {
    expect(filterLibraryNotes(NOTES, "", "LLM Internals")).toEqual([NOTES[1]]);
    expect(filterLibraryNotes(NOTES, "vectors", ALL_TOPICS_KEY)).toEqual([NOTES[0]]);
    expect(filterLibraryNotes(NOTES, "tensors", "LLM Internals")).toEqual([NOTES[1]]);
    expect(filterLibraryNotes(NOTES, "tensors", "AI Systems")).toEqual([]);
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
    const html = renderWithIntl(createElement(LibraryView, { notes: NOTES }));

    expect(html).toContain(enMessages.Common.appName);
    expect(html).toContain(enMessages.Library.tagline);
    expect(html).not.toContain(`href="${ROUTES.admin}"`);
    expect(html).not.toContain(`href="${ROUTES.login}"`);
    expect(html).not.toContain(enMessages.Common.adminDashboard);
    expect(html).toContain(enMessages.Library.allTopics);
    expect(html).toContain(enMessages.Library.searchPlaceholder);
    expect(html).toContain(`href="${getNotePath("rag-basics")}"`);
    expect(html).toContain("RAG Basics");
  });

  it("renders search input inside a form and hides admin entry initially", () => {
    const html = renderWithIntl(createElement(LibraryView, { notes: NOTES }));

    expect(html).toMatch(/<form[^>]*>[\s\S]*<input[^>]*type="search"/);
    expect(html).not.toContain(`href="${ROUTES.admin}"`);
    expect(html).not.toContain(enMessages.Library.adminUnlockedAria);
  });

  it("renders localized empty state when no notes exist", () => {
    const html = renderWithIntl(createElement(LibraryView, { notes: [] }));

    expect(html).toContain(enMessages.Library.emptyTitle);
    expect(html).toContain(enMessages.Library.emptyDescription);
  });
});
