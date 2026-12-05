import { describe, expect, it } from "vitest";
import { parseExtendedMarkdown } from "@/lib/markdown/parse-note";

const SAMPLE_MD = `---
title: How RAG Works
slug: how-rag-works
topic: AI Systems
tags: [rag, embeddings]
status: published
---

LLMs freeze training knowledge.

\`\`\`diagram Flow: Query to Answer
Your Query (raw) -> Embed -> Vector DB -> Answer
\`\`\`

## Phases

1. Index offline
2. Query live

:::example
Pull chunk #42 for refund window.
:::

:::factcheck
Pair vector search with keyword search for exact codes.
:::

:::flashcard
Q: What are the two RAG phases?
A: Offline indexing and live querying.
:::
`;

describe("parseExtendedMarkdown", () => {
  it("extracts frontmatter metadata and ordered content blocks", () => {
    const parsed = parseExtendedMarkdown(SAMPLE_MD);

    expect(parsed.frontmatter).toEqual({
      title: "How RAG Works",
      slug: "how-rag-works",
      topic: "AI Systems",
      tags: ["rag", "embeddings"],
      status: "published",
    });

    expect(parsed.blocks.map((b) => b.type)).toEqual([
      "paragraph",
      "diagram",
      "heading",
      "list",
      "example",
      "factcheck",
    ]);
  });

  it("parses linear arrow diagrams with optional subtitles", () => {
    const parsed = parseExtendedMarkdown(SAMPLE_MD);
    const diagram = parsed.blocks.find((b) => b.type === "diagram");

    expect(diagram).toEqual({
      type: "diagram",
      caption: "Flow: Query to Answer",
      nodes: [
        { label: "Your Query", sub: "raw" },
        { label: "Embed" },
        { label: "Vector DB" },
        { label: "Answer" },
      ],
    });
  });

  it("keeps single-word diagram labels with parenthetical subtitles intact", () => {
    const parsed = parseExtendedMarkdown(
      "```diagram\nQuery -> Answer (less guessing)\n```"
    );
    expect(parsed.blocks[0]).toEqual({
      type: "diagram",
      caption: undefined,
      nodes: [
        { label: "Query" },
        { label: "Answer", sub: "less guessing" },
      ],
    });
  });

  it("extracts reserved v2 flashcards separately without rendering them in v1 blocks", () => {
    const parsed = parseExtendedMarkdown(SAMPLE_MD);

    expect(parsed.flashcards).toEqual([
      {
        question: "What are the two RAG phases?",
        answer: "Offline indexing and live querying.",
      },
    ]);
    expect(parsed.blocks.some((b) => JSON.stringify(b).includes("two RAG phases"))).toBe(
      false
    );
  });
});
