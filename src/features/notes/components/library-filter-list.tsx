"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { ArrowRight, PenLine, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { ALL_TOPICS_KEY, ROUTES, getNotePath } from "@/config/constants";
import { INOTES_THEME } from "@/config/theme";
import type { SampleNoteRecord } from "@/data/sample-notes";
import { verifyAdminTrigger } from "@/features/admin/actions/verify-admin-trigger";

export function filterLibraryNotes(
  notes: SampleNoteRecord[],
  query: string,
  selectedTopic: string
): SampleNoteRecord[] {
  const q = query.trim().toLowerCase();
  return notes.filter((note) => {
    const topicMatch =
      selectedTopic === ALL_TOPICS_KEY || note.topic === selectedTopic;
    if (!topicMatch) return false;
    if (!q) return true;
    return (
      note.title.toLowerCase().includes(q) ||
      note.topic.toLowerCase().includes(q) ||
      note.summary.toLowerCase().includes(q) ||
      note.tags.some((t) => t.toLowerCase().includes(q))
    );
  });
}

export function LibraryFilterList({ notes }: { notes: SampleNoteRecord[] }) {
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
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </div>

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
              {t("emptyTitle")}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("emptyDescription")}
            </p>
          </div>
        ) : (
          <div>
            {filtered.map((note, index) => (
              <div key={note.id}>
                {index > 0 ? <Separator /> : null}
                <Link
                  href={getNotePath(note.slug)}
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
    </>
  );
}
