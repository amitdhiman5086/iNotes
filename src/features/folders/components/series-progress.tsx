"use client";

import { useTranslations } from "next-intl";
import { getOpenedShare } from "@/features/notes/opened";
import { useOpenedSlugs } from "@/features/notes/opened-store";

export function SeriesProgress({
  title,
  noteSlugs,
}: {
  title: string;
  noteSlugs: string[];
}) {
  const t = useTranslations("Library");
  const percent = Math.round(getOpenedShare(useOpenedSlugs(), noteSlugs) * 100);

  return (
    <div
      role="progressbar"
      aria-label={t("readProgressAria", { title })}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="h-0.5 w-full overflow-hidden rounded-full bg-border"
    >
      <div className="h-full bg-primary" style={{ width: `${percent}%` }} />
    </div>
  );
}
