import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FolderSkeleton } from "@/features/folders/components/folder-skeleton";
import { SeriesList } from "@/features/folders/components/series-list";
import { LibrarySkeleton } from "@/features/notes/components/library-skeleton";
import { NoteListItem } from "@/features/notes/components/note-list-item";
import { NoteReaderSkeleton } from "@/features/notes/components/note-reader-skeleton";
import {
  buildDiagramLayout,
  getDiagramDimensions,
} from "@/features/notes/diagram-layout";

describe("NoteListItem loading state", () => {
  it("renders the note card shell with skeleton bars and optional thumbnail", () => {
    const html = renderToStaticMarkup(
      createElement(NoteListItem, { loading: true, showThumbnail: true }),
    );
    expect(html).toContain("rounded-xl border border-border bg-card p-4");
    expect(html).toContain("font-hand text-2xl");
    expect(html).toContain("h-14 w-24");
    expect(html).toContain('data-slot="skeleton"');
  });
});

describe("SeriesList loading state", () => {
  it("renders the requested number of series spine skeletons", () => {
    const html = renderToStaticMarkup(
      createElement(SeriesList, { loading: true, count: 3 }),
    );
    expect(html.match(/w-44 shrink-0/g)).toHaveLength(3);
    expect(html).toContain("font-hand text-xl");
    expect(html).toContain("h-0.5 w-full rounded-full bg-border");
  });
});

describe("LibrarySkeleton", () => {
  it("matches The Desk layout with reserved continue slot, spines, filters, and cards", () => {
    const html = renderToStaticMarkup(
      createElement(LibrarySkeleton, { label: "Loading library..." }),
    );
    expect(html).toMatch(/^<div role="status"/);
    expect(html.match(/Loading library\.\.\./g)).toHaveLength(1);
    expect(html).toContain("h-[4.75rem]");
    expect(html.match(/w-44 shrink-0/g)).toHaveLength(3);
    expect(html).toContain("h-11");
    expect(html.match(/font-hand text-2xl/g)).toHaveLength(5);
  });
});

describe("FolderSkeleton", () => {
  it("matches FolderBrowseView with breadcrumb, header card, section heading, and cards", () => {
    const html = renderToStaticMarkup(
      createElement(FolderSkeleton, { label: "Loading folder..." }),
    );
    expect(html).toMatch(/^<div role="status"/);
    expect(html.match(/Loading folder\.\.\./g)).toHaveLength(1);
    expect(html).toContain("font-hand text-4xl");
    expect(html.match(/font-hand text-2xl/g)).toHaveLength(4);
  });
});

describe("NoteReaderSkeleton", () => {
  it("matches Study Mode with bar, meta line, title, diagram aspect ratio, and TOC rail", () => {
    const grid = getDiagramDimensions(6, "grid");
    const stack = getDiagramDimensions(4, "stack");
    const layout = buildDiagramLayout(
      Array.from({ length: 6 }, (_, i) => ({ label: `N${i}` })),
      "grid",
    );
    expect(grid).toEqual({ width: layout.width, height: layout.height });

    const html = renderToStaticMarkup(
      createElement(NoteReaderSkeleton, { label: "Loading note..." }),
    );
    expect(html).toMatch(/^<div role="status"/);
    expect(html.match(/Loading note\.\.\./g)).toHaveLength(1);
    expect(html).toContain("h-12");
    expect(html).toContain('data-slot="separator"');
    expect(html).toContain("font-hand text-4xl");
    expect(html).toContain(`${grid.width}/${grid.height}`);
    expect(html).toContain(`${stack.width}/${stack.height}`);
    expect(html).toContain("hidden lg:block");
  });
});
