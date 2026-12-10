import Link from "next/link";
import { useTranslations } from "next-intl";
import { cn } from "cn";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ROUTES, getFolderPath } from "@/config/constants";
import { RecallSwitch } from "@/features/notes/components/recall";
import { CopyShareButton } from "@/features/notes/components/note-reader-controls";
import type { FolderRecord } from "@/features/folders/types";

export function ReaderBar({
  slug,
  trail,
  wide,
}: {
  slug: string;
  trail: readonly FolderRecord[];
  wide: boolean;
}) {
  const t = useTranslations("NoteReader");
  const series = trail.at(-1);

  return (
    <div className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-sm">
      <div
        className={cn(
          "mx-auto flex h-12 w-full max-w-3xl items-center gap-2 px-4 sm:px-6",
          wide && "lg:max-w-5xl"
        )}
      >
        <Link
          href={series ? getFolderPath(series.slug) : ROUTES.home}
          aria-label={
            series
              ? t("backToSeries", { series: series.title })
              : t("backToLibrary")
          }
          className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
        >
          <ArrowLeft className="size-4" strokeWidth={1.75} />
        </Link>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">
          {series?.title ?? t("libraryLabel")}
        </span>
        <RecallSwitch />
        <CopyShareButton slug={slug} />
      </div>
      <div
        aria-hidden="true"
        className="reader-progress absolute inset-x-0 bottom-0 h-0.5 bg-primary"
      />
    </div>
  );
}
