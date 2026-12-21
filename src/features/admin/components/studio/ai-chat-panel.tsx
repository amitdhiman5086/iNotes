"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUp, RotateCcw, Sparkles, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { NOTE_LIMITS } from "@/config/constants";
import { getMotionTransition } from "@/config/theme";
import type { AiChatMessage } from "@/features/admin/components/studio/use-ai-chat";
import { cn } from "@/lib/utils";

const MESSAGE_MOTION = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  transition: getMotionTransition("fast"),
} as const;

const EXAMPLE_CHIPS = [
  { labelKey: "aiChipOne", promptKey: "aiChipOnePrompt" },
  { labelKey: "aiChipTwo", promptKey: "aiChipTwoPrompt" },
  { labelKey: "aiChipThree", promptKey: "aiChipThreePrompt" },
] as const;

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
  const detailsId = useId();
  const [showDetails, setShowDetails] = useState(false);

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
          className="-ml-2 text-muted-foreground max-md:min-h-11"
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

  const hasMetaDetails = Boolean(message.topic || message.tags?.length);
  const hasWarnings =
    message.invalid > 0 || message.failedParts > 0 || message.dropped > 0;

  return (
    <div className="space-y-1.5">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span>{t("aiReplySummary", { count: message.added })}</span>
        {canUndo ? (
          <>
            <span aria-hidden="true" className="text-muted-foreground">
              ·
            </span>
            <button
              type="button"
              onClick={onUndo}
              className="hit-area relative font-medium text-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {t("aiUndo")}
            </button>
          </>
        ) : null}
        {hasMetaDetails ? (
          <>
            <span aria-hidden="true" className="text-muted-foreground">
              ·
            </span>
            <button
              type="button"
              aria-expanded={showDetails}
              aria-controls={detailsId}
              onClick={() => setShowDetails((open) => !open)}
              className="hit-area relative text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {showDetails ? t("aiHideDetails") : t("aiDetails")}
            </button>
          </>
        ) : null}
      </p>

      {hasWarnings ? (
        <div className="space-y-1 text-xs text-muted-foreground">
          {message.invalid > 0 ? (
            <p>{t("aiInvalidBlocksSkipped", { count: message.invalid })}</p>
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
                  className="-ml-2 text-muted-foreground max-md:min-h-11"
                >
                  <RotateCcw strokeWidth={1.75} />
                  {t("aiRetryParts")}
                </Button>
              ) : null}
            </>
          ) : null}
          {message.dropped > 0 ? (
            <p>{t("aiBlocksDropped", { count: message.dropped })}</p>
          ) : null}
        </div>
      ) : null}

      {showDetails && hasMetaDetails ? (
        <div
          id={detailsId}
          className="space-y-1 border-t border-border pt-1.5 text-xs text-muted-foreground"
        >
          {message.topic ? (
            <p>{t("aiSetTopic", { topic: message.topic })}</p>
          ) : null}
          {message.tags?.length ? (
            <p>{t("aiSetTags", { tags: message.tags.join(", ") })}</p>
          ) : null}
        </div>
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
  const listRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const reduceMotion = useReducedMotion();
  const sendDisabled = isPending || input.trim() === "";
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
          className="max-md:size-11"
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
          <div className="space-y-3 text-muted-foreground">
            <p>{t("aiPanelEmpty")}</p>
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_CHIPS.map(({ labelKey, promptKey }) => (
                <Button
                  key={labelKey}
                  type="button"
                  variant="outline"
                  size="xs"
                  className="max-md:min-h-11"
                  onClick={() => {
                    onInputChange(t(promptKey));
                    textareaRef.current?.focus();
                  }}
                >
                  {t(labelKey)}
                </Button>
              ))}
            </div>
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
          if (!sendDisabled) onSend();
        }}
      >
        <label htmlFor={inputId} className="sr-only">
          {t("aiInputAria")}
        </label>
        <div className="rounded-lg border border-input bg-card focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring">
          <Textarea
            ref={textareaRef}
            id={inputId}
            value={input}
            maxLength={NOTE_LIMITS.rawNotesMax}
            placeholder={t("aiInputPlaceholder")}
            onChange={(event) => onInputChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                if (!sendDisabled) onSend();
              }
            }}
            className="max-h-60 min-h-24 resize-none border-0 bg-transparent shadow-none focus-visible:outline-0"
          />
          <div className="flex items-center justify-end px-2 pb-2">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="submit"
                    size="icon-sm"
                    className={cn(
                      "max-md:size-11",
                      sendDisabled && "opacity-50"
                    )}
                    aria-label={t("aiSendAction")}
                    aria-keyshortcuts="Meta+Enter Control+Enter"
                    aria-disabled={sendDisabled}
                  />
                }
              >
                <ArrowUp strokeWidth={2} />
              </TooltipTrigger>
              <TooltipContent>{t("aiSendHint")}</TooltipContent>
            </Tooltip>
          </div>
        </div>
      </form>
    </div>
  );
}
