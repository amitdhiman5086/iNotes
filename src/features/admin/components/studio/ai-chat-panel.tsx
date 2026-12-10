"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUp, RotateCcw, Sparkles, Undo2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { NOTE_LIMITS } from "@/config/constants";
import { getMotionTransition } from "@/config/theme";
import type { AiChatMessage } from "@/features/admin/components/studio/use-ai-chat";
import { cn } from "@/lib/utils";

const MESSAGE_MOTION = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  transition: getMotionTransition("fast"),
} as const;

function AssistantReply({
  message,
  canUndo,
  onUndo,
  onRetry,
  retryDisabled,
}: {
  message: Exclude<AiChatMessage, { role: "user" }>;
  canUndo: boolean;
  onUndo: () => void;
  onRetry: (text: string) => void;
  retryDisabled: boolean;
}) {
  const t = useTranslations("Studio");

  if (message.status === "pending") {
    return (
      <p className="flex items-center gap-2 text-muted-foreground">
        <Sparkles
          className="size-4 animate-pulse text-primary motion-reduce:animate-none"
          strokeWidth={1.75}
        />
        {t("aiThinking")}
      </p>
    );
  }
  if (message.status === "error") {
    return (
      <div className="space-y-1">
        <p role="alert" className="text-destructive">
          {t(message.errorKey)}
        </p>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          disabled={retryDisabled}
          onClick={() => onRetry(message.retryText)}
          className="-ml-2 text-muted-foreground"
        >
          <RotateCcw strokeWidth={1.75} />
          {t("aiRetry")}
        </Button>
      </div>
    );
  }
  if (message.undone) {
    return <p className="text-muted-foreground">{t("aiUndone")}</p>;
  }
  return (
    <div className="space-y-1">
      <p>{t("aiAddedBlocks", { count: message.added })}</p>
      {message.topic ? (
        <p className="text-muted-foreground">
          {t("aiSetTopic", { topic: message.topic })}
        </p>
      ) : null}
      {message.tags?.length ? (
        <p className="text-muted-foreground">
          {t("aiSetTags", { tags: message.tags.join(", ") })}
        </p>
      ) : null}
      {message.invalid > 0 ? (
        <p className="text-muted-foreground">
          {t("aiInvalidBlocksSkipped", { count: message.invalid })}
        </p>
      ) : null}
      {message.failedParts > 0 ? (
        <>
          <p className="text-destructive">
            {t("aiPartsFailed", {
              failed: message.failedParts,
              total: message.totalParts,
            })}
          </p>
          {message.failedText ? (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              disabled={retryDisabled}
              onClick={() => onRetry(message.failedText)}
              className="-ml-2 text-muted-foreground"
            >
              <RotateCcw strokeWidth={1.75} />
              {t("aiRetryParts")}
            </Button>
          ) : null}
        </>
      ) : null}
      {message.dropped > 0 ? (
        <p className="text-muted-foreground">
          {t("aiBlocksDropped", { count: message.dropped })}
        </p>
      ) : null}
      {canUndo ? (
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={onUndo}
          className="-ml-2 mt-1 text-muted-foreground"
        >
          <Undo2 strokeWidth={1.75} />
          {t("aiUndo")}
        </Button>
      ) : null}
    </div>
  );
}

export function AiChatPanel({
  messages,
  input,
  onInputChange,
  onSend,
  onRetry,
  isPending,
  undoableId,
  onUndo,
  onClose,
  renderTitle = (text) => (
    <h2 className="font-hand text-2xl font-bold leading-none">{text}</h2>
  ),
}: {
  messages: readonly AiChatMessage[];
  input: string;
  onInputChange: (value: string) => void;
  onSend: () => void;
  onRetry: (text: string) => void;
  isPending: boolean;
  undoableId: string | null;
  onUndo: () => void;
  onClose: () => void;
  renderTitle?: (text: string) => ReactNode;
}) {
  const t = useTranslations("Studio");
  const inputId = useId();
  const hintId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const lastReply = messages.findLast((message) => message.role === "assistant");
  const liveSummary =
    lastReply?.role === "assistant" &&
    lastReply.status === "done" &&
    !lastReply.undone
      ? t("aiAddedBlocks", { count: lastReply.added })
      : lastReply?.role === "assistant" && lastReply.status === "pending"
        ? t("aiThinking")
        : "";

  useEffect(() => {
    const list = listRef.current;
    if (list) {
      list.scrollTo({
        top: list.scrollHeight,
        behavior: reduceMotion ? "auto" : "smooth",
      });
    }
  }, [messages, reduceMotion]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <Sparkles className="size-4 text-primary" strokeWidth={1.75} />
        {renderTitle(t("aiPanelTitle"))}
        <div className="flex-1" />
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t("aiClosePanelAria")}
          onClick={onClose}
        >
          <X strokeWidth={1.75} />
        </Button>
      </div>

      <p role="status" className="sr-only">
        {liveSummary}
      </p>
      <div
        ref={listRef}
        role="log"
        aria-live="off"
        aria-label={t("aiTranscriptAria")}
        tabIndex={0}
        className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm"
      >
        {messages.length === 0 ? (
          <div className="space-y-2 text-muted-foreground">
            <p>{t("aiPanelDescription")}</p>
            <p>{t("aiPanelEmpty")}</p>
          </div>
        ) : null}
        <AnimatePresence initial={false}>
          {messages.map((message) => (
            <motion.div
              key={message.id}
              {...MESSAGE_MOTION}
              initial={message.role === "user" ? false : MESSAGE_MOTION.initial}
              className={cn(
                "flex",
                message.role === "user" ? "justify-end" : "justify-start"
              )}
            >
              <div
                className={cn(
                  "max-w-[90%] rounded-lg px-3 py-2",
                  message.role === "user"
                    ? "whitespace-pre-wrap bg-secondary text-secondary-foreground"
                    : "border border-border bg-card"
                )}
              >
                <span className="sr-only">
                  {message.role === "user"
                    ? t("aiYouLabel")
                    : t("aiAssistantLabel")}
                  :
                </span>
                {message.role === "user" ? (
                  <p className="line-clamp-6">{message.text}</p>
                ) : (
                  <AssistantReply
                    message={message}
                    canUndo={message.id === undoableId}
                    onUndo={onUndo}
                    onRetry={onRetry}
                    retryDisabled={isPending}
                  />
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <form
        className="border-t border-border p-3"
        onSubmit={(event) => {
          event.preventDefault();
          onSend();
        }}
      >
        <label htmlFor={inputId} className="sr-only">
          {t("aiInputAria")}
        </label>
        <div className="rounded-lg border border-input bg-card focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring">
          <Textarea
            id={inputId}
            value={input}
            maxLength={NOTE_LIMITS.rawNotesMax}
            aria-describedby={hintId}
            placeholder={t("aiInputPlaceholder")}
            onChange={(event) => onInputChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                onSend();
              }
            }}
            className="max-h-60 min-h-24 resize-none border-0 bg-transparent shadow-none focus-visible:outline-0"
          />
          <div className="flex items-center justify-between gap-2 px-2 pb-2">
            <p id={hintId} className="text-xs text-muted-foreground">
              {t("aiSendHint")}
            </p>
            <Button
              type="submit"
              size="icon-sm"
              aria-label={t("aiSendAction")}
              disabled={isPending || input.trim() === ""}
            >
              <ArrowUp strokeWidth={2} />
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
