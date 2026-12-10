"use client";

import { useOptimistic, useTransition } from "react";
import Link from "next/link";
import { Copy, ExternalLink, Pencil, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { ROUTES, getAdminNotePath, getNotePath } from "@/config/constants";
import { ADMIN_ACTION_ERROR_KEYS } from "@/features/admin/components/action-error-key";
import {
  FolderFormDialog,
  type ParentOption,
} from "@/features/admin/components/folder-form-dialog";
import { SeedStarterButton } from "@/features/admin/components/seed-starter-button";
import { setNotePublished } from "@/features/notes/actions";
import type { NoteStatus, NoteSummary } from "@/features/notes/types";

export function AdminInventory({
  notes: savedNotes,
  folderOptions = [],
}: {
  notes: NoteSummary[];
  folderOptions?: ParentOption[];
}) {
  const t = useTranslations("Admin");
  const tCommon = useTranslations("Common");
  const [notes, setOptimisticStatus] = useOptimistic(
    savedNotes,
    (current, change: { id: string; status: NoteStatus }) =>
      current.map((n) =>
        n.id === change.id ? { ...n, status: change.status } : n
      )
  );
  const [, startTransition] = useTransition();

  function toggleStatus(id: string, checked: boolean) {
    const nextStatus: NoteStatus = checked ? "published" : "draft";
    startTransition(async () => {
      setOptimisticStatus({ id, status: nextStatus });
      const result = await setNotePublished(id, checked);
      if (!result.ok) {
        toast.error(t(ADMIN_ACTION_ERROR_KEYS[result.error]));
        return;
      }
      const statusLabel =
        nextStatus === "published" ? t("statusPublished") : t("statusDraft");
      toast.success(t("statusToast", { status: statusLabel }));
    });
  }

  async function copyShareLink(slug: string) {
    const url = `${window.location.origin}${getNotePath(slug)}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success(tCommon("copyLinkSuccess"));
    } catch {
      toast.error(tCommon("copyLinkError"));
    }
  }

  const publishedCount = notes.filter((n) => n.status === "published").length;
  const draftCount = notes.length - publishedCount;

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="space-y-1">
          <CardTitle className="font-hand text-2xl font-bold">
            {t("inventoryTitle")}
          </CardTitle>
          <CardDescription>
            {t("inventoryDescription", {
              published: publishedCount,
              draft: draftCount,
            })}
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <FolderFormDialog mode="create" parentOptions={folderOptions} />
          <Link
            href={ROUTES.adminNew}
            className={buttonVariants({
              variant: "default",
              size: "sm",
              className: "min-w-[110px] justify-center",
            })}
          >
            <Plus className="size-4" strokeWidth={1.75} />
            {t("newNote")}
          </Link>
        </div>
      </CardHeader>
      <CardContent className="space-y-0 px-0">
        {notes.length === 0 ? (
          <div className="flex flex-col items-start gap-3 px-5 py-4">
            <p className="text-sm text-muted-foreground">{t("notesEmpty")}</p>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={ROUTES.adminNew}
                className={buttonVariants({
                  variant: "default",
                  size: "sm",
                  className: "min-w-[110px] justify-center",
                })}
              >
                <Plus className="size-4" strokeWidth={1.75} />
                {t("newNote")}
              </Link>
              <SeedStarterButton />
            </div>
          </div>
        ) : null}
        {notes.map((note, idx) => {
          const notePath = getNotePath(note.slug);
          const isPublished = note.status === "published";

          return (
            <div key={note.id}>
              {idx > 0 ? <Separator /> : null}
              <div className="flex flex-col gap-4 px-5 py-4 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={isPublished ? "default" : "secondary"}
                      className="min-w-[76px] justify-center"
                    >
                      {isPublished ? t("statusPublished") : t("statusDraft")}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {note.topic}
                    </span>
                  </div>
                  <p className="font-hand text-2xl font-bold text-foreground">
                    {note.title}
                  </p>
                  <p className="font-mono text-xs text-muted-foreground">
                    {notePath}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2 text-xs font-semibold text-foreground">
                    <span>{t("publishLabel")}</span>
                    <Switch
                      checked={isPublished}
                      onCheckedChange={(checked) =>
                        toggleStatus(note.id, checked)
                      }
                      aria-label={t("togglePublishAria", {
                        title: note.title,
                      })}
                    />
                  </label>

                  <Link
                    href={getAdminNotePath(note.id)}
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                      className: "w-[78px] justify-center",
                    })}
                  >
                    <Pencil className="size-3.5" strokeWidth={1.75} />
                    {t("edit")}
                  </Link>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => copyShareLink(note.slug)}
                  >
                    <Copy className="size-3.5" strokeWidth={1.75} />
                    {t("copyLink")}
                  </Button>

                  {isPublished ? (
                    <Link
                      href={notePath}
                      className={buttonVariants({
                        variant: "secondary",
                        size: "sm",
                        className: "w-[78px] justify-center",
                      })}
                    >
                      <ExternalLink className="size-3.5" strokeWidth={1.75} />
                      {t("view")}
                    </Link>
                  ) : (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled
                      title={t("publishToViewTitle")}
                      className="w-[78px] justify-center"
                    >
                      <ExternalLink className="size-3.5" strokeWidth={1.75} />
                      {t("view")}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
