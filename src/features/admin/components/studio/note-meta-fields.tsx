"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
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
import {
  FOLDER_LIMITS,
  FOLDER_PARENT_NONE_VALUE,
  NOTE_LIMITS,
} from "@/config/constants";
import {
  nextSlug,
  type FolderOption,
  type NoteMetaDraft,
} from "@/features/admin/studio/meta";

export function NoteMetaFields({
  draft,
  folderOptions,
  onChange,
}: {
  draft: NoteMetaDraft;
  folderOptions: FolderOption[];
  onChange: (next: NoteMetaDraft) => void;
}) {
  const t = useTranslations("Studio");
  const baseId = useId();
  const folderItems = [
    { value: FOLDER_PARENT_NONE_VALUE, label: t("folderNone") },
    ...folderOptions.map((option) => ({
      value: option.id,
      label: `${t("folderIndent").repeat(option.depth)}${option.title}`,
    })),
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor={`${baseId}-title`}>{t("titleLabel")}</Label>
        <Input
          id={`${baseId}-title`}
          value={draft.title}
          maxLength={NOTE_LIMITS.titleMax}
          required
          onChange={(event) => {
            const title = event.target.value;
            onChange({
              ...draft,
              title,
              slug: nextSlug(title, draft.slug, draft.slugTouched),
            });
          }}
        />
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
      <div className="space-y-1.5">
        <Label htmlFor={`${baseId}-topic`}>{t("topicLabel")}</Label>
        <Input
          id={`${baseId}-topic`}
          value={draft.topic}
          maxLength={NOTE_LIMITS.topicMax}
          onChange={(event) =>
            onChange({ ...draft, topic: event.target.value })
          }
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${baseId}-tags`}>{t("tagsLabel")}</Label>
        <Input
          id={`${baseId}-tags`}
          value={draft.tags}
          onChange={(event) => onChange({ ...draft, tags: event.target.value })}
        />
        <p className="text-xs text-muted-foreground">
          {t("tagsHint", { max: NOTE_LIMITS.tagsMax })}
        </p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${baseId}-folder`}>{t("folderLabel")}</Label>
        <Select
          items={folderItems}
          value={draft.folderId}
          onValueChange={(value) =>
            onChange({ ...draft, folderId: value ?? FOLDER_PARENT_NONE_VALUE })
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
      </div>
      <div className="flex items-center gap-3 sm:col-span-2">
        <Switch
          id={`${baseId}-published`}
          checked={draft.published}
          onCheckedChange={(published) => onChange({ ...draft, published })}
        />
        <Label htmlFor={`${baseId}-published`}>{t("publishedLabel")}</Label>
      </div>
    </div>
  );
}
