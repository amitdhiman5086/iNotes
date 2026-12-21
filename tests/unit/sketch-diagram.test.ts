import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import enMessages from "../../messages/en.json";
import { NoteReader } from "@/features/notes/components/note-reader";
import { SketchDiagram } from "@/features/notes/components/sketch-diagram";
import { DEFAULT_LOCALE, ROUTES } from "@/config/constants";
import type { ReaderNote } from "@/features/notes/types";

function renderWithIntl(
  element: React.ReactElement,
  messages: typeof enMessages = enMessages
) {
  const providerProps: React.ComponentProps<typeof NextIntlClientProvider> = {
    locale: DEFAULT_LOCALE,
    messages,
    timeZone: "UTC",
    children: element,
  };
  return renderToStaticMarkup(
    createElement(NextIntlClientProvider, providerProps)
  );
}

const NODES = [
  { label: "Query", sub: "raw" },
  { label: "Answer", sub: "grounded" },
];

const BASE_NOTE: ReaderNote = {
  slug: "test-diagram-note",
  title: "Test Diagram Note",
  topic: "Testing",
  tags: ["svg"],
  updatedAt: "2026-12-05",
  blocks: [],
};

const NOTE_WITH_DIAGRAM: ReaderNote = {
  ...BASE_NOTE,
  blocks: [
    {
      id: "d1",
      type: "arrow_flow",
      props: { caption: "Flow: Two Steps", nodes: NODES },
    },
  ],
};

const NOTE_WITH_SKETCH: ReaderNote = {
  ...BASE_NOTE,
  blocks: [
    { id: "s1", type: "sketch", props: { caption: "Boxes", nodes: NODES } },
  ],
};

const NOTE_WITHOUT_DIAGRAM: ReaderNote = {
  ...BASE_NOTE,
  slug: "test-plain-note",
  blocks: [
    {
      id: "p1",
      type: "paragraph",
      props: { text: [{ text: "Just a paragraph without diagrams." }] },
    },
  ],
};

describe("SketchDiagram", () => {
  it("renders hand-drawn <path> node shapes by default (sketch mode)", () => {
    const html = renderWithIntl(
      createElement(SketchDiagram, { nodes: NODES, caption: "Flow" })
    );

    expect(html).toContain("<path");
    expect(html).not.toContain("<rect");
  });

  it("is visible in server HTML without an inline opacity style", () => {
    const html = renderWithIntl(
      createElement(SketchDiagram, { nodes: NODES, caption: "Flow" })
    );
    expect(html).toContain("<figure");
    expect(html).not.toMatch(/<figure[^>]*style=/);
  });

  it("renders crisp <rect> node shapes in technical mode", () => {
    const html = renderWithIntl(
      createElement(SketchDiagram, {
        nodes: NODES,
        caption: "Flow",
        styleMode: "technical",
      })
    );

    expect(html).toContain("<rect");
  });

  it("uses localized Diagram messages for fallback caption and aria-label", () => {
    const html = renderWithIntl(createElement(SketchDiagram, { nodes: NODES }), {
      ...enMessages,
      Diagram: {
        ...enMessages.Diagram,
        defaultCaption: "Localized Flow",
        defaultAriaLabel: "Localized {count} steps",
      },
    });

    expect(html).toContain("Localized Flow");
    expect(html).toContain('aria-label="Localized 2 steps"');
  });
});

describe("SketchDiagram mobile layout", () => {
  it("renders a stacked svg for phones and a grid svg from 640px up", () => {
    const html = renderWithIntl(
      createElement(SketchDiagram, { nodes: NODES, caption: "Flow" })
    );
    expect(html.match(/<svg/g)).toHaveLength(2);
    expect(html).toContain('class="h-auto w-full block"');
    expect(html).toContain('class="h-auto w-full hidden sm:block"');
  });

  it("wraps the stacked svg in a tap target that is hidden from 640px up", () => {
    const html = renderWithIntl(
      createElement(SketchDiagram, { nodes: NODES, caption: "Flow" })
    );
    expect(html).toMatch(
      /<button[^>]*aria-label="Expand diagram: Flow"[^>]*sm:hidden[^>]*>\s*<svg/
    );
  });

  it("gives each svg a title, role img and a distinct marker id", () => {
    const html = renderWithIntl(
      createElement(SketchDiagram, { nodes: NODES, caption: "Flow" })
    );
    expect(html.match(/role="img"/g)).toHaveLength(2);
    expect(html.match(/<title[^>]*>Flow<\/title>/g)).toHaveLength(2);
    const markerIds = [...html.matchAll(/id="(inotes-arrow-sketch-(?:stack|grid)-[^"]+)"/g)].map(
      (match) => match[1]
    );
    expect(markerIds).toHaveLength(2);
    expect(new Set(markerIds).size).toBe(2);
    expect(markerIds.some((id) => id.startsWith("inotes-arrow-sketch-stack-"))).toBe(true);
    expect(markerIds.some((id) => id.startsWith("inotes-arrow-sketch-grid-"))).toBe(true);
  });

  it("lists the steps once in a visually hidden ordered list", () => {
    const html = renderWithIntl(
      createElement(SketchDiagram, { nodes: NODES, caption: "Flow" })
    );
    expect(html.match(/<ol class="sr-only">/g)).toHaveLength(1);
    expect(html).toContain("<li>Query: raw</li>");
  });
});

describe("NoteReader diagram mode toggle", () => {
  it("renders the style toggle inside the diagram caption", () => {
    const html = renderWithIntl(
      createElement(NoteReader, { note: NOTE_WITH_DIAGRAM })
    );

    expect(html).toMatch(
      /<figcaption[^>]*>[\s\S]*role="group"[\s\S]*<\/figcaption>/
    );
    expect(html).toContain(enMessages.NoteReader.sketchMode);
    expect(html).toContain(enMessages.NoteReader.technicalMode);
    expect(html).not.toContain("Sketch SVG");
    expect(html).not.toContain("Technical SVG");
  });

  it("renders Sketch and Technical tabs when the note contains a sketch block", () => {
    const html = renderWithIntl(
      createElement(NoteReader, { note: NOTE_WITH_SKETCH })
    );

    expect(html).toContain(enMessages.NoteReader.sketchMode);
    expect(html).toContain(enMessages.NoteReader.technicalMode);
  });

  it("omits diagram mode tabs when the note has no diagrams", () => {
    const html = renderWithIntl(
      createElement(NoteReader, { note: NOTE_WITHOUT_DIAGRAM })
    );

    expect(html).not.toContain(enMessages.NoteReader.sketchMode);
    expect(html).not.toContain(enMessages.NoteReader.technicalMode);
  });

  it("uses localized NoteReader and Common messages with canonical routes", () => {
    const noteWithCallouts: ReaderNote = {
      ...NOTE_WITH_DIAGRAM,
      blocks: [
        ...NOTE_WITH_DIAGRAM.blocks,
        {
          id: "c1",
          type: "callout",
          props: { variant: "example", text: [{ text: "Example body" }] },
        },
        {
          id: "c2",
          type: "callout",
          props: { variant: "factcheck", text: [{ text: "Fact body" }] },
        },
      ],
    };
    const html = renderWithIntl(
      createElement(NoteReader, { note: noteWithCallouts }),
      {
        ...enMessages,
        Common: {
          ...enMessages.Common,
          copyShareLink: "Localized Copy",
        },
        NoteReader: {
          ...enMessages.NoteReader,
          backToLibrary: "Localized Back",
          sketchMode: "Localized Sketch",
          technicalMode: "Localized Tech",
        },
        Blocks: {
          ...enMessages.Blocks,
          calloutExampleHeading: "Localized Example",
          calloutFactcheckHeading: "Localized Fact",
        },
      }
    );

    expect(html).toContain(`href="${ROUTES.home}"`);
    expect(html).not.toContain(`href="${ROUTES.admin}"`);
    expect(html).not.toContain(`href="${ROUTES.login}"`);
    expect(html).toContain('aria-label="Localized Copy"');
    expect(html).toContain('aria-label="Localized Back"');
    expect(html).toContain("Localized Sketch");
    expect(html).toContain("Localized Tech");
    expect(html).toContain("Localized Example");
    expect(html).toContain("Localized Fact");
  });
});
