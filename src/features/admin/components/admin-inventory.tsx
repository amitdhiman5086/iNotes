"use client";

import { useState } from "react";
import Link from "next/link";
import { Copy, ExternalLink } from "lucide-react";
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
import { getNotePath } from "@/config/constants";
import type { SampleNoteRecord } from "@/data/sample-notes";
import type { NoteStatus } from "@/lib/markdown/parse-note";

export function AdminInventory({
  initialNotes,
}: {
  initialNotes: SampleNoteRecord[];
}) {
  const t = useTranslations("Admin");
  const tCommon = useTranslations("Common");
  const [notes, setNotes] = useState(initialNotes);

  function toggleStatus(id: string, checked: boolean) {
    const nextStatus: NoteStatus = checked ? "published" : "draft";
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, status: nextStatus } : n))
    );
    const statusLabel =
      nextStatus === "published" ? t("statusPublished") : t("statusDraft");
    toast.success(t("statusToast", { status: statusLabel }));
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
      <CardHeader>
        <CardTitle className="font-hand text-2xl font-bold">
          {t("inventoryTitle")}
        </CardTitle>
        <CardDescription>
          {t("inventoryDescription", {
            published: publishedCount,
            draft: draftCount,
          })}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-0 px-0">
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
