import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import enMessages from "../../messages/en.json";
import { NoteReader } from "@/features/notes/components/note-reader";
import { SketchDiagram } from "@/features/notes/components/sketch-diagram";
import { DEFAULT_LOCALE, ROUTES } from "@/config/constants";
import type { SampleNoteRecord } from "@/data/sample-notes";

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

const NOTE_WITH_DIAGRAM: SampleNoteRecord = {
  id: "test-1",
  slug: "test-diagram-note",
  title: "Test Diagram Note",
  topic: "Testing",
  tags: ["svg"],
  status: "published",
  updatedAt: "2026-12-05",
  summary: "Note with a diagram",
  contentMd: `---
title: Test Diagram Note
slug: test-diagram-note
topic: Testing
tags: [svg]
status: published
---

\`\`\`diagram Flow: Two Steps
Query (raw) -> Answer (grounded)
\`\`\`
`,
};

const NOTE_WITHOUT_DIAGRAM: SampleNoteRecord = {
  ...NOTE_WITH_DIAGRAM,
  id: "test-2",
  slug: "test-plain-note",
  contentMd: `---
title: Test Plain Note
slug: test-plain-note
topic: Testing
tags: [text]
status: published
---

Just a paragraph without diagrams.
`,
};

describe("SketchDiagram", () => {
  it("renders hand-drawn <path> node shapes by default (sketch mode)", () => {
    const html = renderWithIntl(
      createElement(SketchDiagram, { nodes: NODES, caption: "Flow" })
    );

    expect(html).toContain(enMessages.Diagram.sketchBadge);
    expect(html).toContain("<path");
    expect(html).not.toContain("<rect");
  });

  it("renders crisp <rect> node shapes in technical mode", () => {
    const html = renderWithIntl(
      createElement(SketchDiagram, {
        nodes: NODES,
        caption: "Flow",
        styleMode: "technical",
      })
    );

    expect(html).toContain(enMessages.Diagram.technicalBadge);
    expect(html).toContain("<rect");
  });

  it("uses localized Diagram messages for fallback caption, aria-label, and badges", () => {
    const html = renderWithIntl(createElement(SketchDiagram, { nodes: NODES }), {
      ...enMessages,
      Diagram: {
        ...enMessages.Diagram,
        defaultCaption: "Localized Flow",
        sketchBadge: "Localized Sketch",
        defaultAriaLabel: "Localized {count} steps",
      },
    });

    expect(html).toContain("Localized Flow");
    expect(html).toContain("Localized Sketch");
    expect(html).toContain('aria-label="Localized 2 steps"');
  });
});

describe("NoteReader diagram mode toggle", () => {
  it("renders Sketch and Technical tabs when the note contains a diagram", () => {
    const html = renderWithIntl(
      createElement(NoteReader, { note: NOTE_WITH_DIAGRAM })
    );

    expect(html).toContain(enMessages.NoteReader.sketchMode);
    expect(html).toContain(enMessages.NoteReader.technicalMode);
    expect(html).toContain(enMessages.Diagram.sketchBadge);
  });

  it("omits diagram mode tabs when the note has no diagrams", () => {
    const html = renderWithIntl(
      createElement(NoteReader, { note: NOTE_WITHOUT_DIAGRAM })
    );

    expect(html).not.toContain(enMessages.NoteReader.sketchMode);
    expect(html).not.toContain(enMessages.NoteReader.technicalMode);
  });

  it("uses localized NoteReader and Common messages with canonical routes", () => {
    const noteWithDirectives: SampleNoteRecord = {
      ...NOTE_WITH_DIAGRAM,
      contentMd: `${NOTE_WITH_DIAGRAM.contentMd}
:::example
Example body
:::

:::factcheck
Fact body
:::
`,
    };
    const html = renderWithIntl(
      createElement(NoteReader, { note: noteWithDirectives }),
      {
        ...enMessages,
        Common: {
          ...enMessages.Common,
          copyShareLink: "Localized Copy",
          admin: "Localized Admin",
        },
        NoteReader: {
          ...enMessages.NoteReader,
          allNotes: "Localized Back",
          sketchMode: "Localized Sketch",
          technicalMode: "Localized Tech",
          exampleHeading: "Localized Example",
          factcheckHeading: "Localized Fact",
        },
      }
    );

    expect(html).toContain(`href="${ROUTES.home}"`);
    expect(html).toContain(`href="${ROUTES.admin}"`);
    expect(html).toContain("Localized Copy");
    expect(html).toContain("Localized Admin");
    expect(html).toContain("Localized Back");
    expect(html).toContain("Localized Sketch");
    expect(html).toContain("Localized Tech");
    expect(html).toContain("Localized Example");
    expect(html).toContain("Localized Fact");
  });
});
