"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { getNotePath } from "@/config/constants";
import { getContinueSlug } from "@/features/notes/opened";
import { useOpenedSlugs } from "@/features/notes/opened-store";

export function ContinueStrip({
  notes,
}: {
  notes: { slug: string; title: string }[];
}) {
  const t = useTranslations("Library");
  const slug = getContinueSlug(useOpenedSlugs());
  const note = slug ? notes.find((item) => item.slug === slug) : undefined;
  if (notes.length === 0) return null;

  return (
    <div className="mb-5 h-[4.75rem]">
      {note ? <ContinueCard note={note} label={t("continueLabel")} /> : null}
    </div>
  );
}

function ContinueCard({
  note,
  label,
}: {
  note: { slug: string; title: string };
  label: string;
}) {
  return (
    <Link
      href={getNotePath(note.slug)}
      className="group flex h-full items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-xs transition-colors duration-(--dur-fast) hover:bg-secondary/55 active:bg-secondary"
    >
      <span className="min-w-0">
        <span className="block text-xs font-semibold text-primary">
          {label}
        </span>
        <span className="block truncate font-hand text-2xl font-bold leading-snug text-foreground">
          {note.title}
        </span>
      </span>
      <ArrowRight
        className="size-4 shrink-0 text-primary"
        strokeWidth={1.75}
        aria-hidden="true"
      />
    </Link>
  );
}
