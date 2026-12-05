export type NoteStatus = "draft" | "published";

export interface NoteFrontmatter {
  title?: string;
  slug?: string;
  topic?: string;
  tags: string[];
  status?: NoteStatus;
}

export interface DiagramNode {
  label: string;
  sub?: string;
}

export interface FlashcardItem {
  question: string;
  answer: string;
}

export type NoteBlock =
  | { type: "heading"; level: 1 | 2 | 3; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "diagram"; caption?: string; nodes: DiagramNode[] }
  | { type: "example"; text: string }
  | { type: "factcheck"; text: string };

export interface ParsedNote {
  frontmatter: NoteFrontmatter;
  blocks: NoteBlock[];
  flashcards: FlashcardItem[];
}

function parseFrontmatter(raw: string): {
  frontmatter: NoteFrontmatter;
  body: string;
} {
  const normalized = raw.replace(/\r\n/g, "\n");
  if (!normalized.startsWith("---\n")) {
    return { frontmatter: { tags: [] }, body: normalized };
  }

  const endIdx = normalized.indexOf("\n---\n", 4);
  if (endIdx === -1) {
    return { frontmatter: { tags: [] }, body: normalized };
  }

  const yamlBlock = normalized.slice(4, endIdx);
  const body = normalized.slice(endIdx + 5);
  const frontmatter: NoteFrontmatter = { tags: [] };

  for (const rawLine of yamlBlock.split("\n")) {
    const line = rawLine.replace(/\s+#.*$/, "").trim();
    if (!line) continue;
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;

    const key = line.slice(0, colonIdx).trim();
    const val = line.slice(colonIdx + 1).trim();

    if (key === "title") frontmatter.title = val;
    else if (key === "slug") frontmatter.slug = val;
    else if (key === "topic") frontmatter.topic = val;
    else if (key === "status" && (val === "draft" || val === "published")) {
      frontmatter.status = val;
    } else if (key === "tags") {
      const cleaned = val.replace(/^\[/, "").replace(/\]$/, "");
      frontmatter.tags = cleaned
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
    }
  }

  return { frontmatter, body };
}

function parseDiagramNodes(rawDiagram: string): DiagramNode[] {
  const lines = rawDiagram
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("flowchart "));

  const isFlowchart = rawDiagram
    .split("\n")
    .some((l) => l.trim().startsWith("flowchart "));

  const tokens: string[] = [];
  for (const line of lines) {
    const parts = line
      .split(/\s*(?:-->|->)\s*/)
      .map((p) => p.trim())
      .filter(Boolean);
    for (const part of parts) {
      // Strip Mermaid node IDs (e.g. Q[Your Query], V[(Vector DB)]), but keep single-word "Label (sub)" intact
      const mermaidMatch = isFlowchart
        ? part.match(/^[A-Za-z0-9_-]+\s*[\[\(]+(.+?)[\]\)]+$/)
        : part.match(/^[A-Za-z0-9_-]+\s*(?:\[\((.+?)\)\]|\[(.+?)\]|\(\((.+?)\)\))$/);
      const extracted = mermaidMatch
        ? mermaidMatch[1] ?? mermaidMatch[2] ?? mermaidMatch[3]
        : part;
      const labelText = extracted.trim();
      if (labelText && tokens[tokens.length - 1] !== labelText) {
        tokens.push(labelText);
      }
    }
  }

  return tokens.map((token) => {
    const subMatch = token.match(/^(.+?)\s*\(([^()]+)\)$/);
    if (subMatch) {
      return { label: subMatch[1].trim(), sub: subMatch[2].trim() };
    }
    return { label: token };
  });
}

function parseFlashcard(raw: string): FlashcardItem | null {
  const qMatch = raw.match(/(?:^|\n)Q:\s*(.+)/);
  const aMatch = raw.match(/(?:^|\n)A:\s*([\s\S]+)/);
  if (!qMatch || !aMatch) return null;
  return {
    question: qMatch[1].trim(),
    answer: aMatch[1].trim(),
  };
}

export function parseExtendedMarkdown(raw: string): ParsedNote {
  const { frontmatter, body } = parseFrontmatter(raw);
  const lines = body.split("\n");
  const blocks: NoteBlock[] = [];
  const flashcards: FlashcardItem[] = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced diagram block: ```diagram ... ```
    if (trimmed.startsWith("```diagram")) {
      const caption = trimmed.slice("```diagram".length).trim() || undefined;
      i += 1;
      const diagramLines: string[] = [];
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        diagramLines.push(lines[i]);
        i += 1;
      }
      i += 1; // skip closing ```
      const nodes = parseDiagramNodes(diagramLines.join("\n"));
      if (nodes.length > 0) {
        blocks.push({ type: "diagram", caption, nodes });
      }
      continue;
    }

    // Directives: :::example, :::factcheck, :::flashcard (reserved v2)
    if (
      trimmed === ":::example" ||
      trimmed === ":::factcheck" ||
      trimmed === ":::flashcard"
    ) {
      const kind = trimmed.slice(3) as "example" | "factcheck" | "flashcard";
      i += 1;
      const inner: string[] = [];
      while (i < lines.length && lines[i].trim() !== ":::") {
        inner.push(lines[i]);
        i += 1;
      }
      i += 1; // skip closing :::
      const text = inner.join("\n").trim();
      if (kind === "flashcard") {
        const card = parseFlashcard(text);
        if (card) flashcards.push(card);
      } else if (text) {
        blocks.push({ type: kind, text });
      }
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3;
      blocks.push({ type: "heading", level, text: headingMatch[2].trim() });
      i += 1;
      continue;
    }

    // Unordered or ordered list
    if (/^([-*]|\d+\.)\s+/.test(trimmed)) {
      const ordered = /^\d+\.\s+/.test(trimmed);
      const items: string[] = [];
      while (i < lines.length) {
        const current = lines[i].trim();
        const itemMatch = ordered
          ? current.match(/^\d+\.\s+(.+)$/)
          : current.match(/^[-*]\s+(.+)$/);
        if (!itemMatch) break;
        items.push(itemMatch[1].trim());
        i += 1;
      }
      blocks.push({ type: "list", ordered, items });
      continue;
    }

    // Paragraph (collect consecutive plain lines)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const current = lines[i].trim();
      if (
        !current ||
        current.startsWith("```diagram") ||
        current.startsWith(":::") ||
        /^#{1,3}\s+/.test(current) ||
        /^([-*]|\d+\.)\s+/.test(current)
      ) {
        break;
      }
      paraLines.push(current);
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: "paragraph", text: paraLines.join(" ") });
    }
  }

  return { frontmatter, blocks, flashcards };
}
