import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NoteReader } from "@/components/notes/note-reader";
import { SketchDiagram } from "@/components/notes/sketch-diagram";
import type { SampleNoteRecord } from "@/data/sample-notes";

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
    const html = renderToStaticMarkup(
      createElement(SketchDiagram, { nodes: NODES, caption: "Flow" })
    );

    expect(html).toContain("Sketch SVG");
    expect(html).toContain("<path");
    expect(html).not.toContain("<rect");
  });

  it("renders crisp <rect> node shapes in technical mode", () => {
    const html = renderToStaticMarkup(
      createElement(SketchDiagram, {
        nodes: NODES,
        caption: "Flow",
        styleMode: "technical",
      })
    );

    expect(html).toContain("Technical SVG");
    expect(html).toContain("<rect");
  });
});

describe("NoteReader diagram mode toggle", () => {
  it("renders Sketch and Technical tabs when the note contains a diagram", () => {
    const html = renderToStaticMarkup(
      createElement(NoteReader, { note: NOTE_WITH_DIAGRAM })
    );

    expect(html).toContain("Sketch");
    expect(html).toContain("Technical");
    expect(html).toContain("Sketch SVG");
  });

  it("omits diagram mode tabs when the note has no diagrams", () => {
    const html = renderToStaticMarkup(
      createElement(NoteReader, { note: NOTE_WITHOUT_DIAGRAM })
    );

    expect(html).not.toContain("Sketch");
    expect(html).not.toContain("Technical");
  });
});
