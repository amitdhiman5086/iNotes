"use client";

import { useMemo, useReducer, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ROUTES } from "@/config/constants";
import { ADMIN_ACTION_ERROR_KEYS } from "@/features/admin/components/action-error-key";
import { AiAssistDialog } from "@/features/admin/components/studio/ai-assist-dialog";
import { DeleteNoteButton } from "@/features/admin/components/studio/delete-note-button";
import { BlockListEditor } from "@/features/admin/components/studio/block-list-editor";
import { BlockPreview } from "@/features/admin/components/studio/block-preview";
import { NoteMetaFields } from "@/features/admin/components/studio/note-meta-fields";
import {
  metaFromNote,
  parseTags,
  toMetaInput,
  type FolderOption,
} from "@/features/admin/studio/meta";
import { planInsert, studioReducer } from "@/features/admin/studio/reducer";
import { saveNote } from "@/features/notes/actions";
import type { NoteRecord } from "@/features/notes/types";

const PANES = { edit: "edit", preview: "preview" } as const;

export function BlockStudio({
  note,
  folderOptions,
}: {
  note: NoteRecord;
  folderOptions: FolderOption[];
}) {
  const t = useTranslations("Studio");
  const tAdmin = useTranslations("Admin");
  const [blocks, dispatch] = useReducer(studioReducer, note.blocks);
  const [draft, setDraft] = useState(() => metaFromNote(note));
  const [updatedAt, setUpdatedAt] = useState(note.updatedAt);
  const [pane, setPane] = useState<string>(PANES.edit);
  const [isPending, startTransition] = useTransition();

  const snapshot = useMemo(
    () => JSON.stringify({ meta: toMetaInput(draft), blocks }),
    [draft, blocks]
  );
  const [savedSnapshot, setSavedSnapshot] = useState(snapshot);
  const isDirty = snapshot !== savedSnapshot;

  function handleSave() {
    const submitted = snapshot;
    startTransition(async () => {
      const result = await saveNote(
        note.id,
        { meta: toMetaInput(draft), blocks },
        updatedAt
      );
      if (!result.ok) {
        toast.error(tAdmin(ADMIN_ACTION_ERROR_KEYS[result.error]));
        return;
      }
      setUpdatedAt(result.data.updatedAt);
      setSavedSnapshot(submitted);
      toast.success(t("saved"));
    });
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 px-4 py-6 sm:px-6 sm:py-10">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-hand text-3xl font-bold leading-none text-foreground">
            {t("editTitle")}
          </h1>
          <p className="min-h-4 text-xs text-muted-foreground" aria-live="polite">
            {isDirty ? t("unsaved") : t("allSaved")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={ROUTES.admin}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <ArrowLeft className="size-4" strokeWidth={1.75} />
            {t("backToAdmin")}
          </Link>
          <AiAssistDialog
            title={draft.title}
            onInsert={(inserted) => {
              const { dropped } = planInsert(blocks, inserted);
              if (dropped > 0) {
                toast.warning(t("aiBlocksDropped", { count: dropped }));
              }
              dispatch({ type: "insertMany", blocks: inserted });
            }}
          />
          <DeleteNoteButton noteId={note.id} title={draft.title} />
          <Button
            type="button"
            size="sm"
            disabled={isPending || !isDirty}
            onClick={handleSave}
            className="min-w-[96px] justify-center"
          >
            {isPending ? t("saving") : t("saveAction")}
          </Button>
        </div>
      </header>

      <Card>
        <CardContent>
          <NoteMetaFields
            draft={draft}
            folderOptions={folderOptions}
            onChange={setDraft}
          />
        </CardContent>
      </Card>

      <Tabs
        value={pane}
        onValueChange={(value) => setPane(String(value))}
        className="gap-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6"
      >
        <TabsList className="lg:hidden">
          <TabsTrigger value={PANES.edit} className="min-w-[88px]">
            {t("editTab")}
          </TabsTrigger>
          <TabsTrigger value={PANES.preview} className="min-w-[88px]">
            {t("previewTab")}
          </TabsTrigger>
        </TabsList>
        <section
          aria-label={t("editTab")}
          className={pane === PANES.edit ? "block" : "hidden lg:block"}
        >
          <BlockListEditor blocks={blocks} dispatch={dispatch} />
        </section>
        <section
          aria-label={t("previewTab")}
          className={pane === PANES.preview ? "block" : "hidden lg:block"}
        >
          <BlockPreview
            title={draft.title}
            topic={draft.topic}
            tags={parseTags(draft.tags)}
            blocks={blocks}
          />
        </section>
      </Tabs>
    </div>
  );
}
