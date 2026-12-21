import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SeriesList } from "@/features/folders/components/series-list";
import { NoteListItem } from "@/features/notes/components/note-list-item";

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
