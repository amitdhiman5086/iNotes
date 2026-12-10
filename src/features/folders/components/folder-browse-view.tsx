import Link from "next/link";
import { useTranslations } from "next-intl";
import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { getFolderPath } from "@/config/constants";
import { FolderBreadcrumbs } from "@/features/folders/components/folder-breadcrumbs";
import type { FolderRecord } from "@/features/folders/types";
import { NoteListItem } from "@/features/notes/components/note-list-item";
import type { NoteSummary } from "@/features/notes/types";

export function FolderBrowseView({
  trail,
  chapters,
  notes,
}: {
  trail: FolderRecord[];
  chapters: FolderRecord[];
  notes: NoteSummary[];
}) {
  const t = useTranslations("Folders");
  const folder = trail[trail.length - 1];
  const isEmpty = chapters.length === 0 && notes.length === 0;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
      <FolderBreadcrumbs trail={trail} />

      <header className="space-y-2 rounded-xl border border-border bg-card px-5 py-4 shadow-xs">
        <Badge variant="secondary">
          {trail.length === 1 ? t("seriesLabel") : t("chapterLabel")}
        </Badge>
        <h1 className="font-hand text-4xl font-bold leading-tight text-foreground">
          {folder.title}
        </h1>
        {folder.description ? (
          <p className="max-w-[66ch] text-sm leading-relaxed text-muted-foreground">
            {folder.description}
          </p>
        ) : null}
      </header>

      {chapters.length > 0 ? (
        <section aria-label={t("chaptersListAria")} className="space-y-3">
          <h2 className="font-hand text-2xl font-bold text-foreground">
            {t("chaptersHeading")}
          </h2>
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
            {chapters.map((child, index) => (
              <div key={child.id}>
                {index > 0 ? <Separator /> : null}
                <Link
                  href={getFolderPath(child.slug)}
                  className="group flex items-center justify-between gap-3 px-5 py-4 transition-colors duration-150 hover:bg-secondary/55 active:bg-secondary sm:px-6"
                >
                  <span className="font-hand text-2xl font-bold text-foreground group-hover:text-primary">
                    {child.title}
                  </span>
                  <ChevronRight
                    className="size-4 text-primary"
                    strokeWidth={1.75}
                  />
                </Link>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {notes.length > 0 ? (
        <section aria-label={t("notesListAria")} className="space-y-3">
          <h2 className="font-hand text-2xl font-bold text-foreground">
            {t("notesHeading")}
          </h2>
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
            {notes.map((note, index) => (
              <div key={note.id}>
                {index > 0 ? <Separator /> : null}
                <NoteListItem note={note} headingLevel="h3" />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {isEmpty ? (
        <div className="rounded-xl border border-border bg-card px-6 py-12 text-center shadow-xs">
          <p className="font-hand text-2xl font-bold text-foreground">
            {t("emptyTitle")}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("emptyDescription")}
          </p>
        </div>
      ) : null}
    </div>
  );
}
