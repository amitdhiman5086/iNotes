import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import enMessages from "../../messages/en.json";
import type { BlockInstance } from "@/blocks";
import { createBlockRegistry, defineBlock } from "@/blocks";
import { BlockRenderer } from "@/blocks/renderer";
import { BLOCK_NESTING, DEFAULT_LOCALE } from "@/config/constants";
import { NoteReader } from "@/features/notes/components/note-reader";
import type { ReaderNote } from "@/features/notes/types";

function renderNote(blocks: BlockInstance[]): string {
  const note: ReaderNote = {
    slug: "n",
    title: "Reader Note",
    topic: "Testing",
    tags: [],
    updatedAt: "2026-12-05T10:00:00Z",
    blocks,
  };
  return renderToStaticMarkup(
    createElement(NextIntlClientProvider, {
      locale: DEFAULT_LOCALE,
      messages: enMessages,
      timeZone: "UTC",
      children: createElement(NoteReader, { note }),
    } satisfies ComponentProps<typeof NextIntlClientProvider>),
  );
}

const arrowFlow = (styleMode?: "sketch" | "technical"): BlockInstance => ({
  id: "d1",
  type: "arrow_flow",
  props: {
    caption: "Flow",
    ...(styleMode ? { styleMode } : {}),
    nodes: [{ label: "Query", sub: "raw" }, { label: "Answer" }],
  },
});

describe("NoteReader block rendering", () => {
  it("renders heading/paragraph/list/callout/code blocks in order", () => {
    const html = renderNote([
      { id: "a", type: "heading", props: { text: "Phases", level: 1 } },
      { id: "b", type: "paragraph", props: { text: [{ text: "Lead text" }] } },
      {
        id: "c",
        type: "list",
        props: { ordered: true, items: [[{ text: "Index" }], [{ text: "Query" }]] },
      },
      {
        id: "d",
        type: "callout",
        props: { variant: "factcheck", text: [{ text: "Verify" }] },
      },
      { id: "e", type: "code", props: { code: "ls -la", language: "bash" } },
    ]);
    const positions = [
      "<h2",
      "Lead text",
      "<ol",
      enMessages.Blocks.calloutFactcheckHeading,
      "ls -la",
    ].map((needle) => html.indexOf(needle, html.indexOf("Reader Note")));
    expect(positions.every((p) => p > 0)).toBe(true);
    expect([...positions].sort((x, y) => x - y)).toEqual(positions);
  });

  it("tags each rendered block wrapper with its block type", () => {
    const html = renderNote([
      { id: "a", type: "heading", props: { text: "Phases", level: 1 } },
      { id: "b", type: "paragraph", props: { text: [{ text: "Lead" }] } },
    ]);
    expect(html).toContain('data-block-type="heading"');
    expect(html).toContain('data-block-type="paragraph"');
  });

  it("renders highlight span as <mark> and escapes HTML", () => {
    const html = renderNote([
      {
        id: "p",
        type: "paragraph",
        props: {
          text: [
            { text: "key", emphasis: "highlight" },
            { text: " <script>alert(1)</script>" },
          ],
        },
      },
    ]);
    expect(html).toContain("<mark");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("unknown block type renders Blocks.unknownBlock fallback without crashing", () => {
    const html = renderNote([
      { id: "u", type: "future_block", props: {} },
      { id: "p", type: "paragraph", props: { text: [{ text: "After" }] } },
    ]);
    expect(html).toContain(enMessages.Blocks.unknownBlock);
    expect(html).toContain("After");
  });

  it("empty blocks renders title and no toggle", () => {
    const html = renderNote([]);
    expect(html).toContain("Reader Note");
    expect(html).not.toContain(enMessages.NoteReader.sketchMode);
  });

  it("technical styleMode seeds technical initial render", () => {
    const technical = renderNote([arrowFlow("technical")]);
    expect(technical).toContain('rx="7"');
    expect(technical).toMatch(
      new RegExp(`aria-pressed="true"[^>]*aria-label="${enMessages.NoteReader.technicalMode}"`),
    );

    const sketch = renderNote([arrowFlow()]);
    expect(sketch).not.toContain('rx="7"');
    expect(sketch).toMatch(
      new RegExp(`aria-pressed="true"[^>]*aria-label="${enMessages.NoteReader.sketchMode}"`),
    );
  });
});

describe("section rail", () => {
  it("anchors headings and lists them in a desktop-only rail", () => {
    const html = renderNote([
      { id: "h1", type: "heading", props: { text: "Phases", level: 1 } },
    ]);
    expect(html).toContain('id="section-h1"');
    expect(html).toContain('href="#section-h1"');
    expect(html).toContain(enMessages.NoteReader.tocAria);
    expect(html).toMatch(/<aside class="hidden lg:block"/);
  });

  it("omits the rail when the note has no headings", () => {
    const html = renderNote([
      { id: "p", type: "paragraph", props: { text: [{ text: "Plain" }] } },
    ]);
    expect(html).not.toContain(enMessages.NoteReader.tocAria);
  });
});

describe("toggle block", () => {
  it("renders summary trigger and keeps children in markup", () => {
    const html = renderNote([
      {
        id: "t",
        type: "toggle",
        props: { summary: "Show detail" },
        children: [
          { id: "p", type: "paragraph", props: { text: [{ text: "Hidden body" }] } },
        ],
      },
    ]);
    expect(html).toContain("Show detail");
    expect(html).toContain("Hidden body");
    expect(html).toMatch(/<button[^>]*aria-expanded="false"/);
  });
});

describe("flashcard block", () => {
  it("renders aria-pressed=false toggle, front visible and back face aria-hidden/inert", () => {
    const html = renderNote([
      {
        id: "f",
        type: "flashcard",
        props: { front: [{ text: "Front text" }], back: [{ text: "Back text" }] },
      },
    ]);
    expect(html).toMatch(/<button[^>]*aria-pressed="false"/);
    expect(html).toContain(enMessages.Blocks.flashcardReveal);
    expect(html).toMatch(/aria-hidden="true"[^>]*inert=""[^>]*>[\s\S]*Back text/);
    expect(html).not.toContain('aria-hidden="false"');
  });
});

describe("columns block", () => {
  const cell = (id: string, text: string): BlockInstance => ({
    id,
    type: "paragraph",
    props: { text: [{ text }] },
  });
  const columns = (children: BlockInstance[]): BlockInstance => ({
    id: "c",
    type: "columns",
    props: { count: 3 },
    children,
  });

  it("renders each child as a grid cell", () => {
    const html = renderNote([columns([cell("a", "Left"), cell("b", "Right")])]);
    expect(html).toContain("lg:grid-cols-3");
    expect(html.match(/data-block-type="paragraph"/g)).toHaveLength(2);
    expect(html.indexOf("Left")).toBeLessThan(html.indexOf("Right"));
  });

  it("shows no diagram toggle for a columns-only note, but does for a nested diagram", () => {
    const toggleLabel = enMessages.NoteReader.diagramStyleAria;
    expect(renderNote([columns([cell("a", "Left")])])).not.toContain(toggleLabel);
    expect(renderNote([columns([arrowFlow()])])).toContain(toggleLabel);
  });
});

describe("BlockRenderer nesting", () => {
  const box = defineBlock<Record<string, unknown>>({
    type: "box",
    label: "Box",
    category: "text",
    supportsChildren: true,
    validateProps: (value): value is Record<string, unknown> =>
      typeof value === "object" && value !== null,
    render: ({ children }) => createElement("section", null, children),
    toPlainText: () => "",
    ai: {
      description: "d",
      whenToUse: "w",
      propSchema: {},
      examples: [],
      allowedInAi: false,
    },
  });
  const registry = createBlockRegistry([box]);
  const node = (id: string, children?: BlockInstance[]): BlockInstance => ({
    id,
    type: "box",
    props: {},
    ...(children ? { children } : {}),
  });
  const render = (blocks: BlockInstance[]) =>
    renderToStaticMarkup(createElement(BlockRenderer, { blocks, registry }));

  it("renders container children nested in the parent wrapper", () => {
    const html = render([node("p", [node("kid")])]);
    expect(html).toMatch(/<section><div data-block-type="box"><section><\/section><\/div><\/section>/);
  });

  it("ignores children past maxDepth", () => {
    const html = render([node("p", [node("kid", [node("deep")])])]);
    expect(html.match(/data-block-type="box"/g)).toHaveLength(
      BLOCK_NESTING.maxDepth
    );
  });
});
