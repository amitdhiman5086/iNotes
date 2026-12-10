import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import enMessages from "../../messages/en.json";
import { NoteReader } from "@/features/notes/components/note-reader";
import { DEFAULT_LOCALE } from "@/config/constants";
import type { ReaderNote } from "@/features/notes/types";

const NOTE: ReaderNote = {
  slug: "recall-note",
  title: "Recall Note",
  topic: "Testing",
  tags: [],
  updatedAt: "2026-12-05",
  blocks: [
    {
      id: "p1",
      type: "paragraph",
      props: {
        text: [
          { text: "The key is " },
          { text: "grounding", emphasis: "highlight" },
        ],
      },
    },
    {
      id: "f1",
      type: "flashcard",
      props: {
        front: [{ text: "Question text" }],
        back: [{ text: "Answer text" }],
      },
    },
  ],
};

function render() {
  const providerProps: React.ComponentProps<typeof NextIntlClientProvider> = {
    locale: DEFAULT_LOCALE,
    messages: enMessages,
    timeZone: "UTC",
    children: createElement(NoteReader, { note: NOTE }),
  };
  return renderToStaticMarkup(
    createElement(NextIntlClientProvider, providerProps),
  );
}

describe("Recall mode markup", () => {
  it("puts an unchecked Recall switch in the sticky reader bar", () => {
    const html = render();
    expect(html).toMatch(/<span[^>]*role="switch"[^>]*aria-checked="false"/);
    expect(html).toContain(enMessages.Recall.label);
    const bar = html.slice(0, html.indexOf("<article"));
    expect(bar).toContain('role="switch"');
  });

  it("renders highlights and flashcards unhidden until recall is on", () => {
    const html = render();
    expect(html).toContain("grounding");
    expect(html).not.toContain("blur-[5px]");
    expect(html).not.toContain(enMessages.Recall.revealLine);
  });

  it("includes an empty polite status region for announcements", () => {
    expect(render()).toMatch(/<span role="status"[^>]*aria-live="polite"[^>]*><\/span>/);
  });
});
