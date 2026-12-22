"use client";

import { useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Copy,
  ExternalLink,
  FolderInput,
  FolderPlus,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { getAdminNotePath, getNotePath } from "@/config/constants";
import { ADMIN_ACTION_ERROR_KEYS } from "@/features/admin/components/action-error-key";
import { DeleteFolderDialog } from "@/features/admin/components/delete-folder-button";
import {
  FolderFormDialog,
  type ParentOption,
} from "@/features/admin/components/folder-form-dialog";
import {
  MoveNoteDialog,
  type MoveNoteTarget,
} from "@/features/admin/components/move-note-dialog";
import { SeedStarterButton } from "@/features/admin/components/seed-starter-button";
import { DeleteNoteDialog } from "@/features/admin/components/studio/delete-note-button";
import { buildAdminDrawerGroups } from "@/features/admin/drawer-groups";
import type { FolderRecord } from "@/features/folders/types";
import { setNotePublished } from "@/features/notes/actions";
import { formatRelativeTime } from "@/features/notes/format";
import { ownerNotesQuery } from "@/features/notes/owner-query";
import type { NoteStatus, NoteSummary } from "@/features/notes/types";
import { useInvalidateNotes } from "@/features/notes/use-invalidate-notes";
import { cn } from "@/lib/utils";

type FolderDialogState =
  | { kind: "edit"; folder: FolderRecord; blockedParentIds: Set<string> }
  | { kind: "add-chapter"; parentId: string }
  | { kind: "delete"; folder: FolderRecord }
  | null;

type NoteDialogState =
  | { kind: "move"; note: MoveNoteTarget }
  | { kind: "delete"; note: { id: string; title: string } }
  | null;

function EmptyDrawerSketch() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 84"
      className="mx-auto h-20 w-28 text-foreground"
      fill="none"
    >
      <rect
        x="18"
        y="16"
        width="84"
        height="54"
        rx="6"
        fill="var(--inotes-example-bg)"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M18 32h84M18 50h84"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="3 3"
      />
      <rect
        x="46"
        y="22"
        width="28"
        height="4"
        rx="2"
        fill="var(--primary)"
      />
      <rect
        x="46"
        y="39"
        width="28"
        height="4"
        rx="2"
        fill="currentColor"
        opacity="0.35"
      />
      <rect
        x="46"
        y="57"
        width="28"
        height="4"
        rx="2"
        fill="currentColor"
        opacity="0.35"
      />
    </svg>
  );
}

function StatusShape({ published, label }: { published: boolean; label: string }) {
  return (
    <span className="inline-flex shrink-0 items-center">
      <span
        aria-hidden="true"
        className={cn(
          "size-2.5 rounded-full",
          published
            ? "bg-primary"
            : "border-2 border-muted-foreground bg-transparent"
        )}
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}

function NoteRow({
  note,
  headingLevel: Heading,
  indented,
  nowMs,
  onTogglePublish,
  onCopyLink,
  onOpenMove,
  onOpenDelete,
}: {
  note: NoteSummary;
  headingLevel: "h3" | "h4";
  indented: boolean;
  nowMs: number;
  onTogglePublish: (note: NoteSummary, checked: boolean) => void;
  onCopyLink: (slug: string) => void;
  onOpenMove: (note: NoteSummary) => void;
  onOpenDelete: (note: NoteSummary) => void;
}) {
  const t = useTranslations("Admin");
  const isPublished = note.status === "published";
  const statusLabel = isPublished ? t("statusPublished") : t("statusDraft");

  return (
    <div
      className={cn(
        "relative flex items-center justify-between gap-3 border-t border-border/70 py-3 pr-4 transition-colors duration-(--dur-fast) hover:bg-secondary/50 active:bg-secondary",
        indented ? "pl-8 sm:pl-10" : "pl-4 sm:pl-5"
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <StatusShape published={isPublished} label={statusLabel} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2.5">
          <Heading className="min-w-0 font-hand text-xl font-bold leading-snug text-foreground">
            <Link
              href={getAdminNotePath(note.id)}
              className="block rounded-sm after:absolute after:inset-0 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <span className="block truncate">{note.title}</span>
            </Link>
          </Heading>
          <time
            dateTime={note.updatedAt}
            className="shrink-0 font-mono text-xs text-muted-foreground"
          >
            {formatRelativeTime(note.updatedAt, nowMs)}
          </time>
        </div>
      </div>

      <div className="relative z-10 flex shrink-0 items-center gap-5">
        <Switch
          checked={isPublished}
          onCheckedChange={(checked) => onTogglePublish(note, checked)}
          aria-label={t("togglePublishAria", { title: note.title })}
        />

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t("noteMenuAria", { title: note.title })}
              />
            }
          >
            <MoreHorizontal strokeWidth={1.75} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onCopyLink(note.slug)}>
              <Copy strokeWidth={1.75} />
              {t("copyLink")}
            </DropdownMenuItem>
            {isPublished ? (
              <DropdownMenuItem render={<Link href={getNotePath(note.slug)} />}>
                <ExternalLink strokeWidth={1.75} />
                {t("view")}
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuItem onClick={() => onOpenMove(note)}>
              <FolderInput strokeWidth={1.75} />
              {t("moveAction")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => onOpenDelete(note)}
            >
              <Trash2 strokeWidth={1.75} />
              {t("deleteAction")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

export function AdminDrawer({
  ownerId,
  folders,
  nowMs,
}: {
  ownerId: string;
  folders: FolderRecord[] | null;
  nowMs: number;
}) {
  const t = useTranslations("Admin");
  const tCommon = useTranslations("Common");
  const router = useRouter();
  const invalidateNotes = useInvalidateNotes();
  const { data: savedNotes = null } = useQuery(ownerNotesQuery(ownerId));
  const [announcement, setAnnouncement] = useState("");
  const [folderDialog, setFolderDialog] = useState<FolderDialogState>(null);
  const [noteDialog, setNoteDialog] = useState<NoteDialogState>(null);
  const [, startTransition] = useTransition();

  const [notes, setOptimisticStatus] = useOptimistic(
    savedNotes ?? [],
    (current, change: { id: string; status: NoteStatus }) =>
      current.map((n) =>
        n.id === change.id ? { ...n, status: change.status } : n
      )
  );

  function toggleStatus(note: NoteSummary, checked: boolean) {
    const nextStatus: NoteStatus = checked ? "published" : "draft";
    startTransition(async () => {
      setOptimisticStatus({ id: note.id, status: nextStatus });
      const result = await setNotePublished(note.id, checked);
      if (!result.ok) {
        toast.error(t(ADMIN_ACTION_ERROR_KEYS[result.error]));
        return;
      }
      const statusLabel =
        nextStatus === "published" ? t("statusPublished") : t("statusDraft");
      toast.success(t("statusToast", { status: statusLabel }));
      setAnnouncement(
        t("publishAnnounce", { title: note.title, status: statusLabel })
      );
      await invalidateNotes();
    });
  }

  async function copyShareLink(slug: string) {
    const url = `${window.location.origin}${getNotePath(slug)}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success(tCommon("copyLinkSuccess"));
      setAnnouncement(tCommon("copyLinkSuccess"));
    } catch {
      toast.error(tCommon("copyLinkError"));
    }
  }

  if (savedNotes === null || folders === null) {
    return (
      <div className="space-y-3">
        {savedNotes === null ? (
          <div
            role="alert"
            className="rounded-xl border border-border bg-card px-5 py-4 text-sm text-destructive shadow-xs"
          >
            {t("notesLoadError")}
          </div>
        ) : null}
        {folders === null ? (
          <div
            role="alert"
            className="rounded-xl border border-border bg-card px-5 py-4 text-sm text-destructive shadow-xs"
          >
            {t("foldersLoadError")}
          </div>
        ) : null}
      </div>
    );
  }

  if (notes.length === 0 && folders.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-card px-6 py-10 text-center shadow-xs">
        <EmptyDrawerSketch />
        <p className="mt-4 text-sm text-muted-foreground">{t("notesEmpty")}</p>
        <div className="mt-4 flex justify-center">
          <SeedStarterButton />
        </div>
      </div>
    );
  }

  const { sections, unfiled } = buildAdminDrawerGroups(notes, folders);
  const allFolderOptions: ParentOption[] = sections.map(
    ({ folder, depth }) => ({
      id: folder.id,
      title: folder.title,
      depth,
    })
  );

  return (
    <>
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <section
        aria-label={t("sectionListAria")}
        className="overflow-hidden rounded-xl border border-border bg-card shadow-xs"
      >
        {sections.map((section, sectionIndex) => {
          const isSeries = section.depth === 0;
          const isFolderPublished = section.folder.status === "published";
          const FolderHeading = isSeries ? "h2" : "h3";
          const noteHeadingLevel = isSeries ? "h3" : "h4";

          return (
            <div
              key={section.folder.id}
              className={sectionIndex > 0 ? "border-t border-border" : undefined}
            >
              <div
                className={cn(
                  "flex items-center justify-between gap-3 py-3 pr-4",
                  isSeries ? "bg-secondary/35 pl-4 sm:pl-5" : "pl-8 sm:pl-10"
                )}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  {isSeries ? (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-4 w-1 shrink-0 rounded-full",
                        isFolderPublished ? "bg-primary" : "bg-border"
                      )}
                    />
                  ) : null}
                  <FolderHeading className="truncate font-hand text-2xl font-bold leading-none text-foreground">
                    {section.folder.title}
                  </FolderHeading>
                  {!isFolderPublished ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                      <span
                        aria-hidden="true"
                        className="size-1.5 rounded-full border border-muted-foreground"
                      />
                      {t("statusDraft")}
                    </span>
                  ) : null}
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t("folderMenuAria", {
                          title: section.folder.title,
                        })}
                      />
                    }
                  >
                    <MoreHorizontal strokeWidth={1.75} />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() =>
                        setFolderDialog({
                          kind: "edit",
                          folder: section.folder,
                          blockedParentIds: section.blockedParentIds,
                        })
                      }
                    >
                      <Pencil strokeWidth={1.75} />
                      {t("folderRename")}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() =>
                        setFolderDialog({
                          kind: "add-chapter",
                          parentId: section.folder.id,
                        })
                      }
                    >
                      <FolderPlus strokeWidth={1.75} />
                      {t("folderAddChapter")}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() =>
                        setFolderDialog({
                          kind: "delete",
                          folder: section.folder,
                        })
                      }
                    >
                      <Trash2 strokeWidth={1.75} />
                      {t("folderDeleteConfirm")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {section.notes.length === 0 && !section.hasChildren ? (
                <p
                  className={cn(
                    "border-t border-border/70 py-2.5 pr-4 text-xs text-muted-foreground",
                    isSeries ? "pl-4 sm:pl-5" : "pl-8 sm:pl-10"
                  )}
                >
                  {t("folderNotesEmpty")}
                </p>
              ) : (
                section.notes.map((note) => (
                  <NoteRow
                    key={note.id}
                    note={note}
                    headingLevel={noteHeadingLevel}
                    indented={!isSeries}
                    nowMs={nowMs}
                    onTogglePublish={toggleStatus}
                    onCopyLink={copyShareLink}
                    onOpenMove={(target) =>
                      setNoteDialog({
                        kind: "move",
                        note: {
                          id: target.id,
                          title: target.title,
                          folderId: target.folderId,
                        },
                      })
                    }
                    onOpenDelete={(target) =>
                      setNoteDialog({
                        kind: "delete",
                        note: { id: target.id, title: target.title },
                      })
                    }
                  />
                ))
              )}
            </div>
          );
        })}

        {unfiled.length > 0 ? (
          <div className={sections.length > 0 ? "border-t border-border" : undefined}>
            <div className="bg-secondary/35 px-4 py-3 sm:px-5">
              <h2 className="font-hand text-2xl font-bold leading-none text-muted-foreground">
                {t("unfiledGroup")}
              </h2>
            </div>
            {unfiled.map((note) => (
              <NoteRow
                key={note.id}
                note={note}
                headingLevel="h3"
                indented={false}
                nowMs={nowMs}
                onTogglePublish={toggleStatus}
                onCopyLink={copyShareLink}
                onOpenMove={(target) =>
                  setNoteDialog({
                    kind: "move",
                    note: {
                      id: target.id,
                      title: target.title,
                      folderId: target.folderId,
                    },
                  })
                }
                onOpenDelete={(target) =>
                  setNoteDialog({
                    kind: "delete",
                    note: { id: target.id, title: target.title },
                  })
                }
              />
            ))}
          </div>
        ) : null}
      </section>

      {folderDialog?.kind === "edit" ? (
        <FolderFormDialog
          mode="edit"
          folder={folderDialog.folder}
          parentOptions={allFolderOptions.filter(
            (option) => !folderDialog.blockedParentIds.has(option.id)
          )}
          open
          onOpenChange={(open) => {
            if (!open) setFolderDialog(null);
          }}
          onSaved={() => router.refresh()}
        />
      ) : null}

      {folderDialog?.kind === "add-chapter" ? (
        <FolderFormDialog
          mode="create"
          defaultParentId={folderDialog.parentId}
          parentOptions={allFolderOptions}
          open
          onOpenChange={(open) => {
            if (!open) setFolderDialog(null);
          }}
          onSaved={() => router.refresh()}
        />
      ) : null}

      {folderDialog?.kind === "delete" ? (
        <DeleteFolderDialog
          folderId={folderDialog.folder.id}
          open
          onOpenChange={(open) => {
            if (!open) setFolderDialog(null);
          }}
          onDeleted={() => router.refresh()}
        />
      ) : null}

      {noteDialog?.kind === "move" ? (
        <MoveNoteDialog
          key={noteDialog.note.id}
          note={noteDialog.note}
          folderOptions={allFolderOptions}
          open
          onOpenChange={(open) => {
            if (!open) setNoteDialog(null);
          }}
          onMoved={() => setAnnouncement(t("noteMoved"))}
        />
      ) : null}

      {noteDialog?.kind === "delete" ? (
        <DeleteNoteDialog
          noteId={noteDialog.note.id}
          title={noteDialog.note.title}
          open
          onOpenChange={(open) => {
            if (!open) setNoteDialog(null);
          }}
        />
      ) : null}
    </>
  );
}
