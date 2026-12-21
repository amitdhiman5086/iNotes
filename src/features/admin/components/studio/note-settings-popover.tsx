"use client";

import { useId, useState } from "react";
import { FolderPlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { FOLDER_LIMITS, FOLDER_PARENT_NONE_VALUE } from "@/config/constants";
import {
  FolderFormDialog,
  type CreatedFolder,
} from "@/features/admin/components/folder-form-dialog";
import { DeleteNoteButton } from "@/features/admin/components/studio/delete-note-button";
import {
  nextSlug,
  type FolderOption,
  type NoteMetaDraft,
} from "@/features/admin/studio/meta";

export function NoteSettingsDialog({
  noteId,
  draft,
  folderOptions,
  open,
  onOpenChange,
  onChange,
  onFolderCreated,
}: {
  noteId: string;
  draft: NoteMetaDraft;
  folderOptions: FolderOption[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChange: (next: NoteMetaDraft) => void;
  onFolderCreated: (folder: CreatedFolder) => void;
}) {
  const t = useTranslations("Studio");
  const tAdmin = useTranslations("Admin");
  const baseId = useId();
  const [creating, setCreating] = useState(false);
  const folderItems = [
    { value: FOLDER_PARENT_NONE_VALUE, label: t("folderNone") },
    ...folderOptions.map((option) => ({
      value: option.id,
      label: `${t("folderIndent").repeat(option.depth)}${option.title}`,
    })),
  ];

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("settingsTitle")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor={`${baseId}-folder`}>{t("folderLabel")}</Label>
              <Select
                items={folderItems}
                value={draft.folderId}
                onValueChange={(value) =>
                  onChange({
                    ...draft,
                    folderId: value ?? FOLDER_PARENT_NONE_VALUE,
                  })
                }
              >
                <SelectTrigger id={`${baseId}-folder`} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {folderItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                className="-ml-2 text-muted-foreground"
                onClick={() => {
                  onOpenChange(false);
                  setCreating(true);
                }}
              >
                <FolderPlus strokeWidth={1.75} />
                {tAdmin("folderCreate")}
              </Button>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${baseId}-slug`}>{t("slugLabel")}</Label>
              <Input
                id={`${baseId}-slug`}
                value={draft.slug}
                maxLength={FOLDER_LIMITS.slugMax}
                className="font-mono"
                onChange={(event) => {
                  const slug = event.target.value;
                  const slugTouched = slug !== "";
                  onChange({
                    ...draft,
                    slug: nextSlug(draft.title, slug, slugTouched),
                    slugTouched,
                  });
                }}
              />
              <p className="text-xs text-muted-foreground">{t("slugHint")}</p>
            </div>
            <Separator />
            <DeleteNoteButton noteId={noteId} title={draft.title} />
          </div>
        </DialogContent>
      </Dialog>
      <FolderFormDialog
        mode="create"
        parentOptions={folderOptions}
        open={creating}
        onOpenChange={setCreating}
        onCreated={(folder) => {
          onFolderCreated(folder);
          onChange({ ...draft, folderId: folder.id });
        }}
      />
    </>
  );
}
