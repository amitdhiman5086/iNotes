"use client";

import { useState, useTransition, type ReactElement } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/constants";
import { ADMIN_ACTION_ERROR_KEYS } from "@/features/admin/components/action-error-key";
import { deleteNote } from "@/features/notes/actions";
import { useInvalidateNotes } from "@/features/notes/use-invalidate-notes";

export function DeleteNoteDialog({
  noteId,
  title,
  open,
  onOpenChange,
  onDeleted,
  trigger,
}: {
  noteId: string;
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
  trigger?: ReactElement;
}) {
  const t = useTranslations("Studio");
  const tAdmin = useTranslations("Admin");
  const [isPending, startTransition] = useTransition();
  const invalidateNotes = useInvalidateNotes();

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteNote(noteId);
      if (!result.ok) {
        toast.error(tAdmin(ADMIN_ACTION_ERROR_KEYS[result.error]));
        return;
      }
      void invalidateNotes();
      onOpenChange(false);
      toast.success(t("noteDeleted"));
      onDeleted?.();
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      {trigger ? <AlertDialogTrigger render={trigger} /> : null}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("deleteTitle")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("deleteDescription", { title: title || t("previewUntitled") })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>
            {t("cancel")}
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDelete}
            disabled={isPending}
            className="min-w-[110px] justify-center"
          >
            {isPending ? t("deleting") : t("deleteConfirm")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function DeleteNoteButton({
  noteId,
  title,
}: {
  noteId: string;
  title: string;
}) {
  const t = useTranslations("Studio");
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <DeleteNoteDialog
      noteId={noteId}
      title={title}
      open={open}
      onOpenChange={setOpen}
      onDeleted={() => router.push(ROUTES.admin)}
      trigger={
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="w-full justify-start text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="size-4" strokeWidth={1.75} />
          {t("deleteAction")}
        </Button>
      }
    />
  );
}
