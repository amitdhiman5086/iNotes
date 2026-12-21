"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { PenLine, Search } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { ALL_TOPICS_KEY, ROUTES } from "@/config/constants";
import { getMotionTransition } from "@/config/theme";
import { verifyAdminTrigger } from "@/features/admin/actions/verify-admin-trigger";
import { NoteListItem } from "@/features/notes/components/note-list-item";
import type { NoteSummary } from "@/features/notes/types";

export function filterLibraryNotes(
  notes: NoteSummary[],
  query: string,
  selectedTopic: string
): NoteSummary[] {
  const q = query.trim().toLowerCase();
  return notes.filter((note) => {
    const topicMatch =
      selectedTopic === ALL_TOPICS_KEY || note.topic === selectedTopic;
    if (!topicMatch) return false;
    if (!q) return true;
    return (
      note.title.toLowerCase().includes(q) ||
      note.topic.toLowerCase().includes(q) ||
      note.tags.some((t) => t.toLowerCase().includes(q))
    );
  });
}

export function LibraryFilterList({ notes }: { notes: NoteSummary[] }) {
  const t = useTranslations("Library");
  const tCommon = useTranslations("Common");
  const [query, setQuery] = useState("");
  const [selectedTopic, setSelectedTopic] = useState<string>(ALL_TOPICS_KEY);
  const [adminRevealed, setAdminRevealed] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const candidate = query.trim();
    if (!candidate || adminRevealed || isPending) {
      return;
    }
    startTransition(async () => {
      try {
        const matched = await verifyAdminTrigger(candidate);
        if (matched) {
          setAdminRevealed(true);
          setQuery("");
        }
      } catch {
        // Fail closed without exposing trigger hints
      }
    });
  }

  const topics = useMemo(() => {
    const unique = Array.from(new Set(notes.map((n) => n.topic)));
    return [ALL_TOPICS_KEY, ...unique];
  }, [notes]);

  const filtered = useMemo(
    () => filterLibraryNotes(notes, query, selectedTopic),
    [notes, query, selectedTopic]
  );

  return (
    <>
      <section
        aria-label={t("filterSectionAria")}
        className="mb-6 space-y-4 rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5"
      >
        <form onSubmit={handleSearchSubmit} className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            strokeWidth={1.75}
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("searchPlaceholder")}
            aria-label={t("searchAria")}
            className="h-10 bg-background pl-9"
          />
        </form>

        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label={t("topicGroupAria")}
        >
          {topics.map((topic) => {
            const active = selectedTopic === topic;
            const label = topic === ALL_TOPICS_KEY ? t("allTopics") : topic;
            return (
              <button
                key={topic}
                type="button"
                onClick={() => setSelectedTopic(topic)}
                aria-pressed={active}
                className={`hit-area relative rounded-full border px-3 py-1 text-xs font-semibold transition-colors duration-(--dur-fast) ${
                  active
                    ? "border-primary text-primary-foreground"
                    : "border-border bg-secondary/70 text-foreground hover:bg-secondary"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="active-topic-pill"
                    transition={getMotionTransition("fast", "inOut")}
                    className="absolute inset-0 rounded-full bg-primary"
                  />
                ) : null}
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </div>

        <p role="status" className="sr-only">
          {t("resultCount", { count: filtered.length })}
        </p>

        {adminRevealed ? (
          <div
            role="region"
            aria-label={t("adminUnlockedAria")}
            className="flex items-center justify-end border-t border-border/60 pt-3"
          >
            <Link
              href={ROUTES.admin}
              prefetch={false}
              className={buttonVariants({ variant: "default", size: "sm" })}
            >
              <PenLine className="size-4" strokeWidth={1.75} />
              {tCommon("adminDashboard")}
            </Link>
          </div>
        ) : null}
      </section>

      <section
        aria-label={t("notesListAria")}
        className="overflow-hidden rounded-xl border border-border bg-card shadow-xs"
      >
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="font-hand text-2xl font-bold text-foreground">
              {notes.length === 0 ? t("noNotesTitle") : t("emptyTitle")}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {notes.length === 0
                ? t("noNotesDescription")
                : t("emptyDescription")}
            </p>
          </div>
        ) : (
          <div>
            {filtered.map((note, index) => (
              <div key={note.id}>
                {index > 0 ? <Separator /> : null}
                <NoteListItem note={note} />
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
