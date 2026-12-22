"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FOLDER_PARENT_NONE_VALUE } from "@/config/constants";
import { ADMIN_ACTION_ERROR_KEYS } from "@/features/admin/components/action-error-key";
import type { ParentOption } from "@/features/admin/components/folder-form-dialog";
import { moveNoteToFolder } from "@/features/notes/actions";
import { useInvalidateNotes } from "@/features/notes/use-invalidate-notes";

export interface MoveNoteTarget {
  id: string;
  title: string;
  folderId: string | null;
}

export function MoveNoteDialog({
  note,
  folderOptions,
  open,
  onOpenChange,
  onMoved,
}: {
  note: MoveNoteTarget | null;
  folderOptions: ParentOption[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onMoved?: () => void;
}) {
  const t = useTranslations("Admin");
  const [folderId, setFolderId] = useState(
    note?.folderId ?? FOLDER_PARENT_NONE_VALUE
  );
  const [isPending, startTransition] = useTransition();
  const invalidateNotes = useInvalidateNotes();

  const items = [
    { value: FOLDER_PARENT_NONE_VALUE, label: t("unfiledGroup") },
    ...folderOptions.map((option) => ({
      value: option.id,
      label: `${t("folderParentIndent").repeat(option.depth)}${option.title}`,
    })),
  ];

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!note) return;
    const nextFolderId =
      folderId === FOLDER_PARENT_NONE_VALUE ? null : folderId;

    startTransition(async () => {
      const result = await moveNoteToFolder(note.id, nextFolderId);
      if (!result.ok) {
        toast.error(t(ADMIN_ACTION_ERROR_KEYS[result.error]));
        return;
      }
      void invalidateNotes();
      toast.success(t("noteMoved"));
      onOpenChange(false);
      onMoved?.();
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("moveNoteTitle")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="move-note-folder">{t("moveNoteFolderLabel")}</Label>
            <Select
              items={items}
              value={folderId}
              onValueChange={(value) =>
                setFolderId(value ?? FOLDER_PARENT_NONE_VALUE)
              }
            >
              <SelectTrigger id="move-note-folder" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {items.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <DialogClose
              render={
                <Button type="button" variant="outline" disabled={isPending} />
              }
            >
              {t("folderCancel")}
            </DialogClose>
            <Button
              type="submit"
              disabled={isPending}
              className="min-w-[90px] justify-center"
            >
              {isPending ? t("moveNoteSaving") : t("moveNoteSave")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
