import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LoadingRegion, SkeletonText } from "@/components/loading-region";
import { Skeleton } from "@/components/ui/skeleton";

function render(node: Parameters<typeof renderToStaticMarkup>[0]) {
  return renderToStaticMarkup(node);
}

describe("LoadingRegion", () => {
  it("announces the label once and hides skeleton shapes", () => {
    const html = render(
      createElement(
        LoadingRegion,
        { label: "Loading library..." },
        createElement(Skeleton, { className: "h-6" }),
      ),
    );

    expect(html).toMatch(/^<div role="status">/);
    expect(html).toContain('<span class="sr-only">Loading library...</span>');
    expect(html).toContain('<div aria-hidden="true"><div data-slot="skeleton"');
    expect(html.match(/Loading library\.\.\./g)).toHaveLength(1);
  });
});

describe("Skeleton", () => {
  it("pulses with opacity only, after a delay, and stops under reduced motion", () => {
    const html = render(createElement(Skeleton));
    expect(html).toContain("animate-pulse");
    expect(html).toContain("[animation-delay:300ms]");
    expect(html).toContain("motion-reduce:animate-none");
  });
});

describe("SkeletonText", () => {
  it("renders one line-height row per line and shortens only the last", () => {
    const html = render(createElement(SkeletonText, { lines: 3, className: "text-sm" }));
    expect(html.match(/h-\[1lh\]/g)).toHaveLength(3);
    expect(html.match(/data-slot="skeleton"/g)).toHaveLength(3);
    expect(html.match(/w-3\/5/g)).toHaveLength(1);
  });

  it("keeps a single line full width", () => {
    const html = render(createElement(SkeletonText));
    expect(html).not.toContain("w-3/5");
  });
});
