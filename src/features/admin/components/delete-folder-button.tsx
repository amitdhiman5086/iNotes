"use client";

import { useState, useTransition, type ReactElement } from "react";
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
import { ADMIN_ACTION_ERROR_KEYS } from "@/features/admin/components/action-error-key";
import { deleteFolder } from "@/features/folders/actions";

export function DeleteFolderDialog({
  folderId,
  open,
  onOpenChange,
  onDeleted,
  trigger,
}: {
  folderId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
  trigger?: ReactElement;
}) {
  const t = useTranslations("Admin");
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteFolder(folderId);
      if (!result.ok) {
        toast.error(t(ADMIN_ACTION_ERROR_KEYS[result.error]));
        return;
      }
      onOpenChange(false);
      toast.success(t("folderDeleted"));
      onDeleted?.();
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      {trigger ? <AlertDialogTrigger render={trigger} /> : null}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("folderDeleteTitle")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("folderDeleteDescription")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>
            {t("folderCancel")}
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDelete}
            disabled={isPending}
          >
            {t("folderDeleteConfirm")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function DeleteFolderButton({
  folderId,
  title,
}: {
  folderId: string;
  title: string;
}) {
  const t = useTranslations("Admin");
  const [open, setOpen] = useState(false);

  return (
    <DeleteFolderDialog
      folderId={folderId}
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t("folderDeleteAria", { title })}
        >
          <Trash2 strokeWidth={1.75} />
        </Button>
      }
    />
  );
}
