"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, BookOpen, PenLine, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { INOTES_THEME } from "@/config/theme";
import type { SampleNoteRecord } from "@/data/sample-notes";

export function LibraryView({ notes }: { notes: SampleNoteRecord[] }) {
  const [query, setQuery] = useState("");
  const [selectedTopic, setSelectedTopic] = useState<string>("All");

  const topics = useMemo(() => {
    const unique = Array.from(new Set(notes.map((n) => n.topic)));
    return ["All", ...unique];
  }, [notes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes.filter((note) => {
      const topicMatch =
        selectedTopic === "All" || note.topic === selectedTopic;
      if (!topicMatch) return false;
      if (!q) return true;
      return (
        note.title.toLowerCase().includes(q) ||
        note.topic.toLowerCase().includes(q) ||
        note.summary.toLowerCase().includes(q) ||
        note.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [notes, query, selectedTopic]);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card px-5 py-4 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-secondary text-primary">
            <BookOpen className="size-4" strokeWidth={1.75} />
          </span>
          <div>
            <h1 className="font-hand text-3xl font-bold leading-none text-foreground">
              iNotes
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Visual revision notes and diagrams in my own words.
            </p>
          </div>
        </div>

        <Link
          href="/admin"
          className={buttonVariants({ variant: "default", size: "sm" })}
        >
          <PenLine className="size-4" strokeWidth={1.75} />
          Admin Dashboard
        </Link>
      </header>

      <section
        aria-label="Filter and search notes"
        className="mb-6 space-y-4 rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5"
      >
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            strokeWidth={1.75}
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes, topics, or #tags..."
            aria-label="Search published notes"
            className="h-10 bg-background pl-9"
          />
        </div>

        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filter by topic"
        >
          {topics.map((topic) => {
            const active = selectedTopic === topic;
            return (
              <button
                key={topic}
                type="button"
                onClick={() => setSelectedTopic(topic)}
                aria-pressed={active}
                className={`relative rounded-full border px-3 py-1 text-xs font-semibold transition-colors duration-150 ${
                  active
                    ? "border-primary text-primary-foreground"
                    : "border-border bg-secondary/70 text-foreground hover:bg-secondary"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="active-topic-pill"
                    transition={{
                      duration: INOTES_THEME.motion.fastMs / 1000,
                      ease: INOTES_THEME.motion.ease,
                    }}
                    className="absolute inset-0 rounded-full bg-primary"
                  />
                ) : null}
                <span className="relative z-10">{topic}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section
        aria-label="Published notes list"
        className="overflow-hidden rounded-xl border border-border bg-card shadow-xs"
      >
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="font-hand text-2xl font-bold text-foreground">
              No matching notes yet
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Try clearing your search or switching back to All topics.
            </p>
          </div>
        ) : (
          <div>
            {filtered.map((note, index) => (
              <div key={note.id}>
                {index > 0 ? <Separator /> : null}
                <Link
                  href={`/notes/${note.slug}`}
                  className="group block px-5 py-5 transition-colors duration-150 hover:bg-secondary/55 sm:px-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="secondary">{note.topic}</Badge>
                        {note.tags.map((tag) => (
                          <Badge key={tag} variant="outline">
                            #{tag}
                          </Badge>
                        ))}
                      </div>
                      <h2 className="font-hand text-3xl font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
                        {note.title}
                      </h2>
                      <p className="max-w-[66ch] text-sm leading-relaxed text-muted-foreground">
                        {note.summary}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-1 text-xs font-semibold text-primary">
                      <span className="font-mono text-muted-foreground">
                        {note.updatedAt}
                      </span>
                      <ArrowRight
                        className="size-4 transition-transform duration-150 group-hover:translate-x-0.5"
                        strokeWidth={1.75}
                      />
                    </div>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
