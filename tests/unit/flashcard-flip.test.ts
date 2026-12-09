import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import enMessages from "../../messages/en.json";
import { FlashcardFlip } from "@/blocks/components/flashcard-flip";
import { DEFAULT_LOCALE } from "@/config/constants";

function render() {
  const providerProps: React.ComponentProps<typeof NextIntlClientProvider> = {
    locale: DEFAULT_LOCALE,
    messages: enMessages,
    timeZone: "UTC",
    children: createElement(FlashcardFlip, {
      front: "Question",
      back: "Answer",
    }),
  };
  return renderToStaticMarkup(
    createElement(NextIntlClientProvider, providerProps),
  );
}

describe("FlashcardFlip markup", () => {
  it("is deterministic so hydration cannot depend on motion preference", () => {
    expect(render()).toBe(render());
  });

  it("drives reduced motion with CSS variants, not inline transforms", () => {
    const html = render();
    expect(html).not.toContain("rotateY(180deg);");
    expect(html).not.toContain('aria-hidden="false"');
    expect(html).toContain("motion-reduce:[transform:none]");
    expect(html).toContain("motion-reduce:[backface-visibility:visible]");
    expect(html).toContain("motion-reduce:opacity-0");
  });

  it("hides only the unrevealed face from assistive tech", () => {
    const html = render();
    expect(html.match(/<div aria-hidden="true"/g)).toHaveLength(1);
  });
});
