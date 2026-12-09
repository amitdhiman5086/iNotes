import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { blockRegistry, type BlockInstance } from "@/blocks";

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
