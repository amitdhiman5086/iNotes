"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "cn";
import type { TocEntry } from "@/features/notes/toc";

const ACTIVE_BAND_ROOT_MARGIN = "-56px 0px -70% 0px";

export function ReaderToc({ entries }: { entries: readonly TocEntry[] }) {
  const t = useTranslations("NoteReader");
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (changes) => {
        for (const { target, isIntersecting } of changes) {
          if (isIntersecting) visible.add(target.id);
          else visible.delete(target.id);
        }
        const first = entries.find((entry) => visible.has(entry.id));
        if (first) setActiveId(first.id);
      },
      { rootMargin: ACTIVE_BAND_ROOT_MARGIN }
    );
    for (const { id } of entries) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [entries]);

  return (
    <nav
      aria-label={t("tocAria")}
      className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto"
    >
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {t("tocTitle")}
      </p>
      <ul className="space-y-0.5 border-l border-border">
        {entries.map((entry) => (
          <li key={entry.id}>
            <a
              href={`#${entry.id}`}
              aria-current={entry.id === activeId ? "location" : undefined}
              className={cn(
                "-ml-px block border-l-2 border-transparent py-1 pr-2 text-sm text-muted-foreground transition-colors duration-(--dur-fast) hover:text-foreground aria-[current=location]:border-primary aria-[current=location]:text-foreground",
                entry.level === 1 && "pl-3",
                entry.level === 2 && "pl-5",
                entry.level === 3 && "pl-7"
              )}
            >
              {entry.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
