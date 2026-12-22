"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FOLDER_PARENT_NONE_VALUE, NOTE_DEFAULT_TOPIC, getAdminNotePath } from "@/config/constants";
import { ADMIN_ACTION_ERROR_KEYS } from "@/features/admin/components/action-error-key";
import { NoteMetaFields } from "@/features/admin/components/studio/note-meta-fields";
import {
  toMetaInput,
  type FolderOption,
  type NoteMetaDraft,
} from "@/features/admin/studio/meta";
import { createNote } from "@/features/notes/actions";
import { useInvalidateNotes } from "@/features/notes/use-invalidate-notes";

const EMPTY_DRAFT: NoteMetaDraft = {
  title: "",
  slug: "",
  slugTouched: false,
  topic: NOTE_DEFAULT_TOPIC,
  tags: "",
  folderId: FOLDER_PARENT_NONE_VALUE,
  published: false,
};

export function NoteCreateForm({
  folderOptions,
}: {
  folderOptions: FolderOption[];
}) {
  const t = useTranslations("Studio");
  const tAdmin = useTranslations("Admin");
  const router = useRouter();
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [isPending, startTransition] = useTransition();
  const invalidateNotes = useInvalidateNotes();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      const result = await createNote(toMetaInput(draft));
      if (!result.ok) {
        toast.error(tAdmin(ADMIN_ACTION_ERROR_KEYS[result.error]));
        return;
      }
      void invalidateNotes();
      toast.success(t("noteCreated"));
      router.push(getAdminNotePath(result.data.id));
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2" className="font-hand text-2xl font-bold">
          {t("newCardTitle")}
        </CardTitle>
        <CardDescription>{t("newCardDescription")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <NoteMetaFields
            draft={draft}
            folderOptions={folderOptions}
            onChange={setDraft}
          />
          <Button
            type="submit"
            disabled={isPending}
            className="min-w-[140px] justify-center"
          >
            {isPending ? t("creating") : t("createAction")}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
