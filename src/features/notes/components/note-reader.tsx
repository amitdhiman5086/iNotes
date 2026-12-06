import type { ReactNode } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowLeft, Lightbulb, ShieldCheck } from "lucide-react";
import {
  CopyShareButton,
  DiagramModeProvider,
  DiagramModeSlot,
  DiagramModeToggle,
} from "@/features/notes/components/note-reader-controls";
import { SketchDiagram } from "@/features/notes/components/sketch-diagram";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ROUTES } from "@/config/constants";
import type { SampleNoteRecord } from "@/data/sample-notes";
import { parseExtendedMarkdown } from "@/lib/markdown/parse-note";

function renderInlineFormatting(text: string): ReactNode[] {
  // Supports ==highlight==, **bold**, *italic*, and `code` cleanly without HTML injection
  const tokenRegex = /(==.+?==|\*\*.+?\*\*|\*[^*]+\*|`[^`]+`)/g;
  const segments = text.split(tokenRegex);

  return segments.map((segment, index) => {
    if (segment.startsWith("==") && segment.endsWith("==")) {
      return (
        <mark
          key={index}
          className="rounded bg-accent px-1.5 py-0.5 font-semibold text-accent-foreground"
        >
          {segment.slice(2, -2)}
        </mark>
      );
    }
    if (segment.startsWith("**") && segment.endsWith("**")) {
      return (
        <strong key={index} className="font-bold text-foreground">
          {segment.slice(2, -2)}
        </strong>
      );
    }
    if (segment.startsWith("*") && segment.endsWith("*")) {
      return <em key={index}>{segment.slice(1, -1)}</em>;
    }
    if (segment.startsWith("`") && segment.endsWith("`")) {
      return (
        <code
          key={index}
          className="rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-[0.86em] text-foreground"
        >
          {segment.slice(1, -1)}
        </code>
      );
    }
    return segment;
  });
}

export function NoteReader({ note }: { note: SampleNoteRecord }) {
  const tCommon = useTranslations("Common");
  const tNoteReader = useTranslations("NoteReader");
  const parsed = parseExtendedMarkdown(note.contentMd);
  const hasDiagrams = parsed.blocks.some((block) => block.type === "diagram");

  const content = (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href={ROUTES.home}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          <ArrowLeft className="size-4" strokeWidth={1.75} />
          {tNoteReader("allNotes")}
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {hasDiagrams ? <DiagramModeToggle /> : null}
          <CopyShareButton slug={note.slug} />
          <Link
            href={ROUTES.admin}
            className={buttonVariants({ variant: "secondary", size: "sm" })}
          >
            {tCommon("admin")}
          </Link>
        </div>
      </div>

      <article className="rounded-xl border border-border bg-card px-5 py-7 shadow-xs sm:px-10 sm:py-9">
        <header className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="secondary">{note.topic}</Badge>
              {note.tags.map((tag) => (
                <Badge key={tag} variant="outline">
                  #{tag}
                </Badge>
              ))}
            </div>
            <time dateTime={note.updatedAt} className="font-mono">
              {note.updatedAt}
            </time>
          </div>

          <h1 className="font-hand text-4xl font-bold leading-tight text-foreground sm:text-5xl">
            {note.title}
          </h1>
        </header>

        <Separator className="my-5" />

        <div className="space-y-4">
          {parsed.blocks.map((block, index) => {
            if (block.type === "heading") {
              if (block.level === 2) {
                return (
                  <h2
                    key={index}
                    className="mt-7 mb-2 font-hand text-3xl font-bold leading-snug text-primary"
                  >
                    {block.text}
                  </h2>
                );
              }
              return (
                <h3
                  key={index}
                  className="mt-5 mb-1 font-hand text-2xl font-bold text-foreground"
                >
                  {block.text}
                </h3>
              );
            }

            if (block.type === "paragraph") {
              return (
                <p
                  key={index}
                  className="max-w-[68ch] text-base leading-relaxed text-foreground"
                >
                  {renderInlineFormatting(block.text)}
                </p>
              );
            }

            if (block.type === "list") {
              const ListTag = block.ordered ? "ol" : "ul";
              return (
                <ListTag
                  key={index}
                  className={`max-w-[68ch] space-y-2 pl-6 text-base leading-relaxed text-foreground ${
                    block.ordered ? "list-decimal" : "list-disc"
                  }`}
                >
                  {block.items.map((item, itemIdx) => (
                    <li key={itemIdx}>{renderInlineFormatting(item)}</li>
                  ))}
                </ListTag>
              );
            }

            if (block.type === "diagram") {
              return (
                <DiagramModeSlot
                  key={index}
                  sketch={
                    <SketchDiagram
                      nodes={block.nodes}
                      caption={block.caption}
                      styleMode="sketch"
                    />
                  }
                  technical={
                    <SketchDiagram
                      nodes={block.nodes}
                      caption={block.caption}
                      styleMode="technical"
                    />
                  }
                />
              );
            }

            if (block.type === "example") {
              return (
                <section
                  key={index}
                  aria-label={tNoteReader("exampleAria")}
                  className="rounded-xl border border-inotes-example-border bg-inotes-example-bg px-4 py-3.5"
                >
                  <h3 className="mb-1.5 flex items-center gap-2 font-hand text-2xl font-bold text-foreground">
                    <Lightbulb
                      className="size-4 text-primary"
                      strokeWidth={1.75}
                    />
                    {tNoteReader("exampleHeading")}
                  </h3>
                  <p className="max-w-[65ch] text-sm leading-relaxed text-foreground">
                    {renderInlineFormatting(block.text)}
                  </p>
                </section>
              );
            }

            if (block.type === "factcheck") {
              return (
                <section
                  key={index}
                  aria-label={tNoteReader("factcheckAria")}
                  className="rounded-xl border border-inotes-fact-border bg-inotes-fact-bg px-4 py-3.5"
                >
                  <h3 className="mb-1.5 flex items-center gap-2 font-hand text-2xl font-bold text-inotes-secondary-ink">
                    <ShieldCheck className="size-4" strokeWidth={1.75} />
                    {tNoteReader("factcheckHeading")}
                  </h3>
                  <p className="max-w-[65ch] text-sm leading-relaxed text-foreground">
                    {renderInlineFormatting(block.text)}
                  </p>
                </section>
              );
            }

            return null;
          })}
        </div>
      </article>
    </div>
  );

  return hasDiagrams ? (
    <DiagramModeProvider>{content}</DiagramModeProvider>
  ) : (
    content
  );
}
