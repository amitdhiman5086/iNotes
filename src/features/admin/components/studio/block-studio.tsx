"use client";

import {
  type ReactNode,
  useEffect,
  useEffectEvent,
  useMemo,
  useReducer,
  useState,
  useTransition,
} from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import type { BlockInstance } from "@/blocks";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  FOLDER_PARENT_NONE_VALUE,
  NOTE_DEFAULT_TOPIC,
  STUDIO_DOCKED_AI_QUERY,
} from "@/config/constants";
import type { AiMetaSuggestion } from "@/features/admin/ai/meta-schema";
import { ADMIN_ACTION_ERROR_KEYS } from "@/features/admin/components/action-error-key";
import { AiChatPanel } from "@/features/admin/components/studio/ai-chat-panel";
import { BlockCanvas } from "@/features/admin/components/studio/block-canvas";
import { NoteCanvasHeader } from "@/features/admin/components/studio/note-canvas-header";
import { NoteSettingsPopover } from "@/features/admin/components/studio/note-settings-popover";
import {
  StudioTopBar,
  type SaveStatus,
} from "@/features/admin/components/studio/studio-top-bar";
import {
  useAiChat,
  type AiApplyResult,
} from "@/features/admin/components/studio/use-ai-chat";
import {
  insertFolderOption,
  joinTags,
  metaFromNote,
  parseTags,
  toMetaInput,
  type FolderOption,
  type NoteMetaDraft,
} from "@/features/admin/studio/meta";
import { planInsert, studioReducer } from "@/features/admin/studio/reducer";
import { saveNote } from "@/features/notes/actions";
import type { NoteRecord } from "@/features/notes/types";
import { useMediaQuery } from "@/hooks/use-media-query";

interface AiInsertSnapshot {
  messageId: string;
  before: BlockInstance[];
  after: BlockInstance[];
  topic?: string;
  tags?: string;
}

function isTopicUnset(topic: string): boolean {
  const trimmed = topic.trim();
  return trimmed === "" || trimmed === NOTE_DEFAULT_TOPIC;
}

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
  const [draft, setDraft] = useState<NoteMetaDraft>(() => metaFromNote(note));
  const [folders, setFolders] = useState(folderOptions);
  const [updatedAt, setUpdatedAt] = useState(note.updatedAt);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [aiChoice, setAiChoice] = useState<boolean | null>(null);
  const [lastAiInsert, setLastAiInsert] = useState<AiInsertSnapshot | null>(
    null
  );
  const [isPending, startTransition] = useTransition();
  const docked = useMediaQuery(STUDIO_DOCKED_AI_QUERY);
  const aiOpen = aiChoice ?? (docked && note.blocks.length === 0);

  const snapshot = useMemo(
    () => JSON.stringify({ meta: toMetaInput(draft), blocks }),
    [draft, blocks]
  );
  const [savedSnapshot, setSavedSnapshot] = useState(snapshot);
  const isDirty = snapshot !== savedSnapshot;
  const status: SaveStatus = isPending ? "saving" : isDirty ? "dirty" : "saved";

  function handleSave() {
    if (isPending || !isDirty) return;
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
    });
  }

  const onSaveShortcut = useEffectEvent((event: KeyboardEvent) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      handleSave();
    }
  });
  const onBeforeUnload = useEffectEvent((event: BeforeUnloadEvent) => {
    if (isDirty) event.preventDefault();
  });
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => onSaveShortcut(event);
    const unload = (event: BeforeUnloadEvent) => onBeforeUnload(event);
    window.addEventListener("keydown", keydown);
    window.addEventListener("beforeunload", unload);
    return () => {
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("beforeunload", unload);
    };
  }, []);

  function applyAiResult(
    messageId: string,
    incoming: BlockInstance[],
    meta: AiMetaSuggestion | undefined
  ): AiApplyResult {
    const plan = planInsert(blocks, incoming);
    dispatch({ type: "set", blocks: plan.blocks });
    const topic =
      meta?.topic && isTopicUnset(draft.topic) ? meta.topic : undefined;
    const tags =
      meta?.tags && parseTags(draft.tags).length === 0 ? meta.tags : undefined;
    if (topic || tags) {
      setDraft((current) => ({
        ...current,
        ...(topic ? { topic } : {}),
        ...(tags ? { tags: joinTags(tags) } : {}),
      }));
    }
    setLastAiInsert({
      messageId,
      before: blocks,
      after: plan.blocks,
      ...(topic ? { topic: draft.topic } : {}),
      ...(tags ? { tags: draft.tags } : {}),
    });
    return {
      added: incoming.length - plan.dropped,
      dropped: plan.dropped,
      ...(topic ? { topic } : {}),
      ...(tags ? { tags } : {}),
    };
  }

  const chat = useAiChat({ title: draft.title, onResult: applyAiResult });
  const undoableId =
    lastAiInsert && blocks === lastAiInsert.after
      ? lastAiInsert.messageId
      : null;

  function handleUndo() {
    if (!lastAiInsert || blocks !== lastAiInsert.after) return;
    const { before, topic, tags, messageId } = lastAiInsert;
    dispatch({ type: "set", blocks: before });
    if (topic !== undefined || tags !== undefined) {
      setDraft((current) => ({
        ...current,
        ...(topic !== undefined ? { topic } : {}),
        ...(tags !== undefined ? { tags } : {}),
      }));
    }
    chat.markUndone(messageId);
    setLastAiInsert(null);
  }

  const folderLabel =
    draft.folderId === FOLDER_PARENT_NONE_VALUE
      ? t("folderNone")
      : (folders.find((option) => option.id === draft.folderId)?.title ??
        t("folderNone"));

  const panel = (renderTitle?: (text: string) => ReactNode) => (
    <AiChatPanel
      messages={chat.messages}
      input={chat.input}
      onInputChange={chat.setInput}
      onSend={chat.send}
      onRetry={chat.retry}
      isPending={chat.isPending}
      undoableId={undoableId}
      onUndo={handleUndo}
      onClose={() => setAiChoice(false)}
      renderTitle={renderTitle}
    />
  );

  return (
    <div className="flex min-h-dvh flex-col">
      <StudioTopBar
        folderLabel={folderLabel}
        status={status}
        published={draft.published}
        onPublishedChange={(published) =>
          setDraft((current) => ({ ...current, published }))
        }
        aiOpen={aiOpen}
        onToggleAi={() => setAiChoice(!aiOpen)}
        settings={
          <NoteSettingsPopover
            noteId={note.id}
            draft={draft}
            folderOptions={folders}
            onChange={setDraft}
            onFolderCreated={(folder) =>
              setFolders((current) => insertFolderOption(current, folder))
            }
          />
        }
        onSave={handleSave}
      />
      <div className="flex flex-1">
        <div className="min-w-0 flex-1 px-3 pb-24 pt-6 sm:px-6 sm:pt-10">
          <article className="mx-auto w-full max-w-3xl rounded-xl border border-border bg-card px-5 py-8 shadow-xs sm:px-12 sm:py-12">
            <NoteCanvasHeader draft={draft} onChange={setDraft} />
            <Separator className="my-6" />
            <BlockCanvas
              blocks={blocks}
              activeId={activeId}
              onActiveChange={setActiveId}
              onOpenAi={() => setAiChoice(true)}
              dispatch={dispatch}
            />
          </article>
        </div>
        {docked && aiOpen ? (
          <aside className="sticky top-14 h-[calc(100dvh-3.5rem)] w-[400px] shrink-0 border-l border-border bg-card">
            {panel()}
          </aside>
        ) : null}
      </div>
      {docked ? null : (
        <Sheet open={aiOpen} onOpenChange={(open) => setAiChoice(open)}>
          <SheetContent
            side="right"
            showCloseButton={false}
            className="w-full gap-0 p-0 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] sm:max-w-md"
          >
            {panel((text) => (
              <SheetTitle className="font-hand text-2xl font-bold leading-none">
                {text}
              </SheetTitle>
            ))}
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
}
