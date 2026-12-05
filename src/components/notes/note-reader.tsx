"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Copy, Lightbulb, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SketchDiagram } from "@/components/notes/sketch-diagram";
import { INOTES_THEME, type DiagramStyle } from "@/config/theme";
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
  const [copied, setCopied] = useState(false);
  const [diagramStyle, setDiagramStyle] = useState<DiagramStyle>(
    INOTES_THEME.diagramStyle
  );
  const parsed = parseExtendedMarkdown(note.contentMd);
  const hasDiagrams = parsed.blocks.some((block) => block.type === "diagram");

  function handleDiagramStyleChange(value: unknown) {
    if (value === "sketch" || value === "technical") {
      setDiagramStyle(value);
    }
  }

  async function handleCopyShareLink() {
    const shareUrl = `${window.location.origin}/notes/${note.slug}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success("Share link copied");
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("Could not copy link");
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          <ArrowLeft className="size-4" strokeWidth={1.75} />
          All notes
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {hasDiagrams ? (
            <Tabs
              value={diagramStyle}
              onValueChange={handleDiagramStyleChange}
              aria-label="Diagram style"
            >
              <TabsList className="group-data-horizontal/tabs:h-7">
                <TabsTrigger value="sketch" className="min-w-[74px] text-xs">
                  Sketch
                </TabsTrigger>
                <TabsTrigger value="technical" className="min-w-[74px] text-xs">
                  Technical
                </TabsTrigger>
              </TabsList>
            </Tabs>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopyShareLink}
          >
            {copied ? (
              <Check className="size-4 text-primary" strokeWidth={1.75} />
            ) : (
              <Copy className="size-4" strokeWidth={1.75} />
            )}
            {copied ? "Copied" : "Copy share link"}
          </Button>
          <Link
            href="/admin"
            className={buttonVariants({ variant: "secondary", size: "sm" })}
          >
            Admin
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
                <SketchDiagram
                  key={index}
                  nodes={block.nodes}
                  caption={block.caption}
                  styleMode={diagramStyle}
                />
              );
            }

            if (block.type === "example") {
              return (
                <section
                  key={index}
                  aria-label="Concrete recall example"
                  className="rounded-xl border border-inotes-example-border bg-inotes-example-bg px-4 py-3.5"
                >
                  <h3 className="mb-1.5 flex items-center gap-2 font-hand text-2xl font-bold text-foreground">
                    <Lightbulb
                      className="size-4 text-primary"
                      strokeWidth={1.75}
                    />
                    Concrete Example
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
                  aria-label="Fact-check note"
                  className="rounded-xl border border-inotes-fact-border bg-inotes-fact-bg px-4 py-3.5"
                >
                  <h3 className="mb-1.5 flex items-center gap-2 font-hand text-2xl font-bold text-inotes-secondary-ink">
                    <ShieldCheck className="size-4" strokeWidth={1.75} />
                    Fact-Check Note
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
}
