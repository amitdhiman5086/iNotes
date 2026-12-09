import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NextIntlClientProvider } from "next-intl";
import enMessages from "../../messages/en.json";
import {
  blockRegistry,
  createBlockRegistry,
  defineBlock,
  type BlockInstance,
  type BlockRegistry,
} from "@/blocks";
import { BlockRenderer } from "@/blocks/renderer";
import { DEFAULT_LOCALE } from "@/config/constants";

function render(block: BlockInstance): string {
  const def = blockRegistry.get(block.type);
  if (!def) throw new Error(`missing ${block.type}`);
  return renderToStaticMarkup(createElement("div", null, def.render({ block })));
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
    expect(heading.validateProps({ text: "x", level: 1, extra: 1 })).toBe(false);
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
      })
    ).toBe("a b");
  });
});

describe("list block", () => {
  const items = [[{ text: "one" }], [{ text: "two", emphasis: "bold" as const }]];

  it("ordered list renders ol with li per item", () => {
    const html = render({ id: "l", type: "list", props: { ordered: true, items } });
    expect(html).toContain("<ol");
    expect(html.match(/<li>/g)).toHaveLength(2);
    expect(html).toContain("list-decimal");
  });

  it("unordered list renders ul", () => {
    const html = render({ id: "l", type: "list", props: { ordered: false, items } });
    expect(html).toContain("<ul");
  });

  it("rejects empty items", () => {
    expect(
      blockRegistry.get("list")!.validateProps({ ordered: true, items: [] })
    ).toBe(false);
  });

  it("toPlainText emits one line per item", () => {
    expect(
      blockRegistry.get("list")!.toPlainText({
        id: "l",
        type: "list",
        props: { ordered: false, items },
      })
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
      createElement(NextIntlClientProvider, providerProps)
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
      registry
    );
    expect(html).toContain("<section><div><p");
  });
});

describe("callout block", () => {
  const text = [{ text: "body" }];
  function renderCallout(props: Record<string, unknown>) {
    const def = blockRegistry.get("callout")!;
    return renderToStaticMarkup(
      createElement(
        NextIntlClientProvider,
        {
          locale: DEFAULT_LOCALE,
          messages: enMessages,
          children: def.render({
            block: { id: "c", type: "callout", props },
          }),
        } satisfies ComponentProps<typeof NextIntlClientProvider>
      )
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
      blockRegistry.get("callout")!.validateProps({ variant: "danger", text })
    ).toBe(false);
  });

  it("toPlainText includes title and text", () => {
    expect(
      blockRegistry.get("callout")!.toPlainText({
        id: "c",
        type: "callout",
        props: { variant: "tip", title: "T", text },
      })
    ).toBe("T\nbody");
  });
});

describe("code block", () => {
  function renderCode(props: Record<string, unknown>) {
    const def = blockRegistry.get("code")!;
    return renderToStaticMarkup(
      createElement(
        NextIntlClientProvider,
        {
          locale: DEFAULT_LOCALE,
          messages: enMessages,
          children: def.render({ block: { id: "k", type: "code", props } }),
        } satisfies ComponentProps<typeof NextIntlClientProvider>
      )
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
      blockRegistry.get("code")!.validateProps({ code: "x", language: "my lang" })
    ).toBe(false);
  });

  it("toPlainText returns code verbatim", () => {
    expect(
      blockRegistry.get("code")!.toPlainText({
        id: "k",
        type: "code",
        props: { code: "a\nb" },
      })
    ).toBe("a\nb");
  });
});
