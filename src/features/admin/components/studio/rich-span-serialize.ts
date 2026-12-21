import type { RichTextSpans } from "@/blocks/definitions/rich-text";
import { BLOCK_LIMITS } from "@/config/constants";

type Span = RichTextSpans[number];
type Emphasis = NonNullable<Span["emphasis"]>;

export interface DomLikeNode {
  nodeType: number;
  nodeName: string;
  textContent: string | null;
  childNodes?: ArrayLike<DomLikeNode>;
}

const TAG_TO_EMPHASIS: Record<string, Emphasis> = {
  MARK: "highlight",
  STRONG: "bold",
  B: "bold",
  EM: "italic",
  I: "italic",
  CODE: "code",
};

const BLOCK_LINE_TAGS = new Set(["DIV", "P"]);

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function openTagForEmphasis(emphasis: Emphasis): string {
  switch (emphasis) {
    case "highlight":
      return '<mark class="rounded bg-accent px-1.5 py-0.5 font-semibold text-accent-foreground">';
    case "bold":
      return '<strong class="font-bold text-foreground">';
    case "italic":
      return "<em>";
    case "code":
      return '<code class="rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-[0.86em] text-foreground">';
  }
}

function closeTagForEmphasis(emphasis: Emphasis): string {
  switch (emphasis) {
    case "highlight":
      return "</mark>";
    case "bold":
      return "</strong>";
    case "italic":
      return "</em>";
    case "code":
      return "</code>";
  }
}

export function spansToEditableHtml(spans: RichTextSpans): string {
  return spans
    .map((span) => {
      const escaped = escapeHtml(span.text);
      if (!span.emphasis) return escaped;
      return `${openTagForEmphasis(span.emphasis)}${escaped}${closeTagForEmphasis(span.emphasis)}`;
    })
    .join("");
}

export function mergeAdjacentSpans(spans: readonly Span[]): RichTextSpans {
  const merged: Span[] = [];
  for (const span of spans) {
    if (!span.text) continue;
    const text = span.text.slice(0, BLOCK_LIMITS.spanTextMax);
    const prev = merged.at(-1);
    if (prev && prev.emphasis === span.emphasis) {
      const combined = prev.text + text;
      if (combined.length <= BLOCK_LIMITS.spanTextMax) {
        prev.text = combined;
        continue;
      }
    }
    merged.push(span.emphasis ? { text, emphasis: span.emphasis } : { text });
  }
  return merged.slice(0, BLOCK_LIMITS.spansMax);
}

function pushSpan(
  result: Span[],
  text: string,
  emphasis?: Emphasis
): void {
  if (!text) return;
  result.push(emphasis ? { text, emphasis } : { text });
}

function collectNodes(
  nodes: ArrayLike<DomLikeNode>,
  inherited?: Emphasis
): Span[] {
  const result: Span[] = [];
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (node.nodeType === 3) {
      pushSpan(result, node.textContent ?? "", inherited);
      continue;
    }
    if (node.nodeType === 1) {
      const name = node.nodeName.toUpperCase();
      if (name === "BR") {
        pushSpan(result, "\n", inherited);
        continue;
      }
      if (
        BLOCK_LINE_TAGS.has(name) &&
        result.length > 0 &&
        !result.at(-1)?.text.endsWith("\n")
      ) {
        pushSpan(result, "\n", inherited);
      }
      const nextEmphasis = Object.hasOwn(TAG_TO_EMPHASIS, name)
        ? TAG_TO_EMPHASIS[name]
        : inherited;
      if (node.childNodes && node.childNodes.length > 0) {
        result.push(...collectNodes(node.childNodes, nextEmphasis));
      } else if (node.textContent) {
        pushSpan(result, node.textContent, nextEmphasis);
      }
    }
  }
  return result;
}

export function serializeNodesToSpans(nodes: ArrayLike<DomLikeNode>): RichTextSpans {
  return mergeAdjacentSpans(collectNodes(nodes));
}
