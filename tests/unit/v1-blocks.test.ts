import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NextIntlClientProvider } from "next-intl";
import enMessages from "../../messages/en.json";
import {
  blockInstanceSchema,
  blockRegistry,
  createBlockRegistry,
  defineBlock,
  type BlockInstance,
  type BlockRegistry,
} from "@/blocks";
import { BlockRenderer } from "@/blocks/renderer";
import { SketchDiagram } from "@/features/notes/components/sketch-diagram";
import { DEFAULT_LOCALE } from "@/config/constants";
import { getNoteImagePublicUrl } from "@/lib/supabase/storage";

function render(block: BlockInstance): string {
  const def = blockRegistry.get(block.type);
  if (!def) throw new Error(`missing ${block.type}`);
  return renderToStaticMarkup(
    createElement("div", null, def.render({ block })),
  );
}

describe("heading and paragraph blocks", () => {
  it("registers heading and paragraph in blockRegistry", () => {
    expect(blockRegistry.has("heading")).toBe(true);
    expect(blockRegistry.has("paragraph")).toBe(true);
  });

  it("heading level 1 renders h2 with font-hand", () => {
    const html = render({
      id: "h",
      type: "heading",
      props: { text: "Intro", level: 1 },
    });
    expect(html).toContain("<h2");
    expect(html).toContain("font-hand");
    expect(html).toContain("Intro");
  });

  it("paragraph renders highlight span as mark", () => {
    const html = render({
      id: "p",
      type: "paragraph",
      props: {
        text: [{ text: "a " }, { text: "key", emphasis: "highlight" }],
      },
    });
    expect(html).toContain("<mark");
    expect(html).toContain("key</mark>");
  });

  it("escapes span text instead of injecting HTML", () => {
    const html = render({
      id: "p",
      type: "paragraph",
      props: { text: [{ text: "<script>x</script>" }] },
    });
    expect(html).not.toContain("<script>");
  });

  it("rejects heading level 4, extra props, and empty spans", () => {
    const heading = blockRegistry.get("heading")!;
    const paragraph = blockRegistry.get("paragraph")!;
    expect(heading.validateProps({ text: "x", level: 4 })).toBe(false);
    expect(heading.validateProps({ text: "x", level: 1, extra: 1 })).toBe(
      false,
    );
    expect(paragraph.validateProps({ text: [] })).toBe(false);
    expect(paragraph.validateProps({ text: [{ text: "" }] })).toBe(false);
  });

  it("toPlainText joins span text", () => {
    const def = blockRegistry.get("paragraph")!;
    expect(
      def.toPlainText({
        id: "p",
        type: "paragraph",
        props: { text: [{ text: "a " }, { text: "b", emphasis: "bold" }] },
      }),
    ).toBe("a b");
  });
});

describe("list block", () => {
  const items = [
    [{ text: "one" }],
    [{ text: "two", emphasis: "bold" as const }],
  ];

  it("ordered list renders ol with li per item", () => {
    const html = render({
      id: "l",
      type: "list",
      props: { ordered: true, items },
    });
    expect(html).toContain("<ol");
    expect(html.match(/<li>/g)).toHaveLength(2);
    expect(html).toContain("list-decimal");
  });

  it("unordered list renders ul", () => {
    const html = render({
      id: "l",
      type: "list",
      props: { ordered: false, items },
    });
    expect(html).toContain("<ul");
  });

  it("rejects empty items", () => {
    expect(
      blockRegistry.get("list")!.validateProps({ ordered: true, items: [] }),
    ).toBe(false);
  });

  it("toPlainText emits one line per item", () => {
    expect(
      blockRegistry.get("list")!.toPlainText({
        id: "l",
        type: "list",
        props: { ordered: false, items },
      }),
    ).toBe("one\ntwo");
  });
});

describe("BlockRenderer", () => {
  function renderAll(blocks: BlockInstance[], registry?: BlockRegistry) {
    const providerProps: ComponentProps<typeof NextIntlClientProvider> = {
      locale: DEFAULT_LOCALE,
      messages: enMessages,
      children: createElement(BlockRenderer, { blocks, registry }),
    };
    return renderToStaticMarkup(
      createElement(NextIntlClientProvider, providerProps),
    );
  }

  const heading: BlockInstance = {
    id: "a",
    type: "heading",
    props: { text: "First", level: 1 },
  };
  const para: BlockInstance = {
    id: "b",
    type: "paragraph",
    props: { text: [{ text: "Second" }] },
  };

  it("renders known blocks in order", () => {
    const html = renderAll([heading, para]);
    expect(html.indexOf("First")).toBeGreaterThan(-1);
    expect(html.indexOf("First")).toBeLessThan(html.indexOf("Second"));
  });

  it("unknown type renders neutral placeholder without throwing", () => {
    const html = renderAll([{ id: "x", type: "future_widget", props: {} }]);
    expect(html).toContain(enMessages.Blocks.unknownBlock);
    expect(html).toContain("border-dashed");
  });

  it("invalid props render placeholder", () => {
    const html = renderAll([
      { id: "x", type: "heading", props: { text: "x", level: 9 } },
    ]);
    expect(html).toContain(enMessages.Blocks.unknownBlock);
  });

  it("nested children of a non-container block are ignored", () => {
    const html = renderAll([{ ...heading, children: [para] }]);
    expect(html).toContain("First");
    expect(html).not.toContain("Second");
  });

  it("passes rendered children to container blocks", () => {
    const registry = createBlockRegistry([
      defineBlock<{ label: string }>({
        type: "box",
        label: "Box",
        category: "callout",
        supportsChildren: true,
        validateProps: (v): v is { label: string } =>
          typeof v === "object" && v !== null && "label" in v,
        render: ({ children }) => createElement("section", null, children),
        ai: {
          description: "Container",
          whenToUse: "Test",
          propSchema: {},
          examples: [],
          allowedInAi: false,
        },
        toPlainText: (block) => block.props.label,
      }),
      ...blockRegistry.list(),
    ]);
    const html = renderAll(
      [{ id: "c", type: "box", props: { label: "l" }, children: [para] }],
      registry,
    );
    expect(html).toContain('<section><div data-block-type="paragraph"><p');
  });
});

describe("callout block", () => {
  const text = [{ text: "body" }];
  function renderCallout(props: Record<string, unknown>) {
    const def = blockRegistry.get("callout")!;
    return renderToStaticMarkup(
      createElement(NextIntlClientProvider, {
        locale: DEFAULT_LOCALE,
        messages: enMessages,
        children: def.render({
          block: { id: "c", type: "callout", props },
        }),
      } satisfies ComponentProps<typeof NextIntlClientProvider>),
    );
  }

  it("each callout variant renders its token classes and default heading", () => {
    const expected = {
      example: ["bg-inotes-example-bg", "Example"],
      factcheck: ["bg-inotes-fact-bg", "Fact check"],
      tip: ["bg-muted", "Tip"],
      warning: ["border-destructive/40", "Warning"],
    } as const;
    for (const [variant, [cls, heading]] of Object.entries(expected)) {
      const html = renderCallout({ variant, text });
      expect(html).toContain(cls);
      expect(html).toContain(heading);
      expect(html).toContain('role="note"');
    }
  });

  it("custom title overrides default", () => {
    const html = renderCallout({ variant: "tip", title: "Remember", text });
    expect(html).toContain("Remember");
    expect(html).not.toContain(">Tip<");
  });

  it("rejects unknown variant", () => {
    expect(
      blockRegistry.get("callout")!.validateProps({ variant: "danger", text }),
    ).toBe(false);
  });

  it("toPlainText includes title and text", () => {
    expect(
      blockRegistry.get("callout")!.toPlainText({
        id: "c",
        type: "callout",
        props: { variant: "tip", title: "T", text },
      }),
    ).toBe("T\nbody");
  });
});

describe("code block", () => {
  function renderCode(props: Record<string, unknown>) {
    const def = blockRegistry.get("code")!;
    return renderToStaticMarkup(
      createElement(NextIntlClientProvider, {
        locale: DEFAULT_LOCALE,
        messages: enMessages,
        children: def.render({ block: { id: "k", type: "code", props } }),
      } satisfies ComponentProps<typeof NextIntlClientProvider>),
    );
  }

  it("code renders pre/code with language badge and copy button label", () => {
    const html = renderCode({ code: "ls -la", language: "bash" });
    expect(html).toContain("<pre");
    expect(html).toContain("<code>ls -la</code>");
    expect(html).toContain("bash");
    expect(html).toContain(`aria-label="${enMessages.Blocks.codeCopy}"`);
  });

  it("code text is escaped, not injected as HTML", () => {
    const html = renderCode({ code: "<img src=x onerror=alert(1)>" });
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img");
  });

  it("rejects language with spaces", () => {
    expect(
      blockRegistry
        .get("code")!
        .validateProps({ code: "x", language: "my lang" }),
    ).toBe(false);
  });

  it("toPlainText returns code verbatim", () => {
    expect(
      blockRegistry.get("code")!.toPlainText({
        id: "k",
        type: "code",
        props: { code: "a\nb" },
      }),
    ).toBe("a\nb");
  });
});

describe("image block", () => {
  const BASE = "https://proj.supabase.co";
  afterEach(() => vi.unstubAllEnvs());

  it("getNoteImagePublicUrl encodes each path segment", () => {
    expect(getNoteImagePublicUrl("u/n/a b.png", `${BASE}/`)).toBe(
      `${BASE}/storage/v1/object/public/note-images/u/n/a%20b.png`,
    );
  });

  it("storagePath resolves to note-images public URL", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", BASE);
    const html = render({
      id: "i",
      type: "image",
      props: { storagePath: "u/n/pic.png", alt: "A pic", caption: "Cap" },
    });
    expect(html).toContain(
      `src="${BASE}/storage/v1/object/public/note-images/u/n/pic.png"`,
    );
    expect(html).toContain('loading="lazy"');
    expect(html).toContain("Cap");
  });

  it("storagePath renders nothing when the storage host is unset", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    const html = render({
      id: "i",
      type: "image",
      props: { storagePath: "u/n/pic.png", alt: "A pic" },
    });
    expect(html).not.toContain("<img");
  });

  it("url variant renders as-is", () => {
    const html = render({
      id: "i",
      type: "image",
      props: { url: "https://cdn.example.com/a.png", alt: "A" },
    });
    expect(html).toContain('src="https://cdn.example.com/a.png"');
  });

  it("rejects both/neither source, http url, '..' path, empty alt", () => {
    const def = blockRegistry.get("image")!;
    expect(
      def.validateProps({
        storagePath: "u/n/a.png",
        url: "https://a.co/x.png",
        alt: "a",
      }),
    ).toBe(false);
    expect(def.validateProps({ alt: "a" })).toBe(false);
    expect(def.validateProps({ url: "http://a.co/x.png", alt: "a" })).toBe(
      false,
    );
    expect(def.validateProps({ storagePath: "u/n/..", alt: "a" })).toBe(false);
    expect(def.validateProps({ storagePath: "../n/a.png", alt: "a" })).toBe(
      false,
    );
    expect(def.validateProps({ url: "https://a.co/x.png", alt: "" })).toBe(
      false,
    );
  });

  it("toPlainText returns alt + caption", () => {
    expect(
      blockRegistry.get("image")!.toPlainText({
        id: "i",
        type: "image",
        props: { url: "https://a.co/x.png", alt: "Alt", caption: "Cap" },
      }),
    ).toBe("Alt\nCap");
  });
});

function renderIntl(block: BlockInstance): string {
  const def = blockRegistry.get(block.type);
  if (!def) throw new Error(`missing ${block.type}`);
  return renderToStaticMarkup(
    createElement(NextIntlClientProvider, {
      locale: DEFAULT_LOCALE,
      messages: enMessages,
      children: def.render({ block }),
    } satisfies ComponentProps<typeof NextIntlClientProvider>),
  );
}

describe("arrow_flow block", () => {
  const nodes = [{ label: "Your Query" }, { label: "Vector DB", sub: "search" }];

  it("renders sketch <path> without <rect> by default and passes spec envelope", () => {
    const envelope = {
      id: "blk_01",
      type: "arrow_flow",
      props: {
        caption: "RAG Pipeline",
        styleMode: "sketch",
        nodes: [
          { label: "Your Query" },
          { label: "Embed Text" },
          { label: "Vector DB" },
          { label: "Grounded Answer" },
        ],
      },
      children: [],
      meta: { author: "human" },
    };
    expect(blockInstanceSchema.safeParse(envelope).success).toBe(true);
    expect(blockRegistry.get("arrow_flow")!.validateProps(envelope.props)).toBe(
      true,
    );
    const html = renderIntl(envelope as BlockInstance);
    expect(html).toContain("<path");
    expect(html).not.toContain("<rect");
    expect(html).toContain("RAG Pipeline");
    expect(html).toContain("marker-end");
  });

  it("renders a single-word label and multi-word sub as separate text", () => {
    const html = renderIntl({
      id: "a",
      type: "arrow_flow",
      props: {
        nodes: [{ label: "Answer", sub: "less guessing" }, { label: "Next" }],
      },
    });
    expect(html).toMatch(/>Answer</);
    expect(html).toMatch(/>less guessing</);
  });

  it("rejects 1-node and unknown-key props", () => {
    const def = blockRegistry.get("arrow_flow")!;
    expect(def.validateProps({ nodes: [{ label: "a" }] })).toBe(false);
    expect(def.validateProps({ nodes, extra: 1 })).toBe(false);
    expect(def.validateProps({ nodes: [{ label: "a" }, { label: "" }] })).toBe(
      false,
    );
    expect(def.validateProps({ nodes, styleMode: "neon" })).toBe(false);
  });

  it("toPlainText joins caption and labels", () => {
    expect(
      blockRegistry.get("arrow_flow")!.toPlainText({
        id: "a",
        type: "arrow_flow",
        props: { caption: "Flow", nodes },
      }),
    ).toBe("Flow\nYour Query -> Vector DB (search)");
  });
});

describe("sketch block", () => {
  const nodes = [{ label: "Cache", sub: "hot" }, { label: "Disk" }];

  it("renders boxes with no marker-end connectors", () => {
    const html = renderIntl({ id: "s", type: "sketch", props: { nodes } });
    expect(html).toContain("<path");
    expect(html).toContain("Cache");
    expect(html).not.toContain("marker-end");
    expect(html).not.toContain("<marker");
  });

  it("sketch technical slot renders <rect>", () => {
    const html = renderToStaticMarkup(
      createElement(NextIntlClientProvider, {
        locale: DEFAULT_LOCALE,
        messages: enMessages,
        children: createElement(SketchDiagram, {
          nodes,
          styleMode: "technical",
          connected: false,
        }),
      } satisfies ComponentProps<typeof NextIntlClientProvider>),
    );
    expect(html).toContain("<rect");
    expect(html).not.toContain("marker-end");
  });

  it("SketchDiagram connected=false uses boxes aria label", () => {
    const html = renderIntl({ id: "s", type: "sketch", props: { nodes } });
    expect(html).toContain('aria-label="Sketch with 2 boxes"');
  });

  it("accepts one node, rejects empty nodes and unknown keys", () => {
    const def = blockRegistry.get("sketch")!;
    expect(def.validateProps({ nodes: [{ label: "a" }] })).toBe(true);
    expect(def.validateProps({ nodes: [] })).toBe(false);
    expect(def.validateProps({ nodes, paths: "M0 0" })).toBe(false);
  });

  it("toPlainText joins caption and labels", () => {
    expect(
      blockRegistry.get("sketch")!.toPlainText({
        id: "s",
        type: "sketch",
        props: { caption: "Layers", nodes },
      }),
    ).toBe("Layers\nCache (hot), Disk");
  });
});
