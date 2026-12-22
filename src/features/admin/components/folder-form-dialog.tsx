"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Pencil, Plus } from "lucide-react";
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
  DialogTrigger,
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
import { Switch } from "@/components/ui/switch";
import { FOLDER_LIMITS, FOLDER_PARENT_NONE_VALUE } from "@/config/constants";
import { ADMIN_ACTION_ERROR_KEYS } from "@/features/admin/components/action-error-key";
import { createFolder, updateFolder } from "@/features/folders/actions";
import type { FolderRecord } from "@/features/folders/types";
import { useInvalidateFolders } from "@/features/folders/use-invalidate-folders";

export interface ParentOption {
  id: string;
  title: string;
  depth: number;
}

export interface CreatedFolder {
  id: string;
  title: string;
  parentId: string | null;
}

type FolderFormDialogProps =
  | {
      mode: "create";
      parentOptions: ParentOption[];
      folder?: undefined;
      defaultParentId?: string;
      /** Controlled use: render no trigger and let the caller open it. */
      open?: boolean;
      onOpenChange?: (open: boolean) => void;
      onCreated?: (folder: CreatedFolder) => void;
    }
  | {
      mode: "edit";
      parentOptions: ParentOption[];
      folder: FolderRecord;
      defaultParentId?: undefined;
      open?: boolean;
      onOpenChange?: (open: boolean) => void;
      onCreated?: undefined;
    };

export function FolderFormDialog(props: FolderFormDialogProps) {
  const t = useTranslations("Admin");
  const [ownOpen, setOwnOpen] = useState(false);
  const { mode, folder, defaultParentId, onCreated } = props;
  const controlled = props.open !== undefined;
  const open = controlled ? props.open : ownOpen;
  const setOpen = (next: boolean) => {
    if (controlled) props.onOpenChange?.(next);
    else setOwnOpen(next);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {controlled ? null : mode === "create" ? (
        <DialogTrigger
          render={
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-w-[110px] justify-center"
            />
          }
        >
          <Plus className="size-4" strokeWidth={1.75} />
          {t("folderCreate")}
        </DialogTrigger>
      ) : (
        <DialogTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t("folderEditAria", { title: folder.title })}
            />
          }
        >
          <Pencil strokeWidth={1.75} />
        </DialogTrigger>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t(
              mode === "create"
                ? "folderDialogCreateTitle"
                : "folderDialogEditTitle"
            )}
          </DialogTitle>
        </DialogHeader>
        <FolderForm
          key={`${folder?.id ?? "new"}-${defaultParentId ?? "root"}`}
          folder={folder}
          defaultParentId={defaultParentId}
          parentOptions={props.parentOptions}
          onCreated={onCreated}
          onDone={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function FolderForm({
  folder,
  defaultParentId,
  parentOptions,
  onCreated,
  onDone,
}: {
  folder?: FolderRecord;
  defaultParentId?: string;
  parentOptions: ParentOption[];
  onCreated?: (folder: CreatedFolder) => void;
  onDone: () => void;
}) {
  const t = useTranslations("Admin");
  const [title, setTitle] = useState(folder?.title ?? "");
  const [slug, setSlug] = useState(folder?.slug ?? "");
  const [parentId, setParentId] = useState(
    folder?.parentId ?? defaultParentId ?? FOLDER_PARENT_NONE_VALUE
  );
  const [position, setPosition] = useState(String(folder?.position ?? 0));
  const [published, setPublished] = useState(folder?.status === "published");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const invalidateFolders = useInvalidateFolders();

  const parentItems = [
    { value: FOLDER_PARENT_NONE_VALUE, label: t("folderParentNone") },
    ...parentOptions.map((option) => ({
      value: option.id,
      label: `${t("folderParentIndent").repeat(option.depth)}${option.title}`,
    })),
  ];

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = {
      title,
      slug,
      parentId: parentId === FOLDER_PARENT_NONE_VALUE ? null : parentId,
      position: Number(position),
      published,
    };

    startTransition(async () => {
      const result = folder
        ? await updateFolder(folder.id, input)
        : await createFolder(input);
      if (!result.ok) {
        const message = t(ADMIN_ACTION_ERROR_KEYS[result.error]);
        setErrorMessage(message);
        toast.error(message);
        return;
      }
      void invalidateFolders();
      toast.success(t(folder ? "folderUpdated" : "folderCreated"));
      if (!folder && result.data) {
        onCreated?.({
          id: result.data.id,
          title: input.title.trim(),
          parentId: input.parentId,
        });
      }
      onDone();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="folder-title">{t("folderTitleLabel")}</Label>
        <Input
          id="folder-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={FOLDER_LIMITS.titleMax}
          required
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="folder-slug">{t("folderSlugLabel")}</Label>
        <Input
          id="folder-slug"
          value={slug}
          onChange={(event) => setSlug(event.target.value)}
          maxLength={FOLDER_LIMITS.slugMax}
          className="font-mono"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="folder-parent">{t("folderParentLabel")}</Label>
        <Select
          items={parentItems}
          value={parentId}
          onValueChange={(value) =>
            setParentId(value ?? FOLDER_PARENT_NONE_VALUE)
          }
        >
          <SelectTrigger id="folder-parent" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {parentItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-end justify-between gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="folder-position">{t("folderPositionLabel")}</Label>
          <Input
            id="folder-position"
            type="number"
            min={0}
            max={FOLDER_LIMITS.positionMax}
            step={1}
            value={position}
            onChange={(event) => setPosition(event.target.value)}
            className="w-28"
          />
        </div>
        <label className="flex items-center gap-2 pb-1 text-sm font-medium">
          <span>{t("folderPublishedLabel")}</span>
          <Switch checked={published} onCheckedChange={setPublished} />
        </label>
      </div>
      {errorMessage ? (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage}
        </p>
      ) : null}
      <DialogFooter>
        <DialogClose
          render={<Button type="button" variant="outline" disabled={isPending} />}
        >
          {t("folderCancel")}
        </DialogClose>
        <Button
          type="submit"
          disabled={isPending}
          className="min-w-[90px] justify-center"
        >
          {isPending ? t("folderSaving") : t("folderSave")}
        </Button>
      </DialogFooter>
    </form>
  );
}
