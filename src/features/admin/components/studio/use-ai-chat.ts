"use client";

import { useLayoutEffect, useRef, useState, useTransition } from "react";
import type { BlockInstance } from "@/blocks";
import { ROUTES } from "@/config/constants";
import type { AiMetaSuggestion } from "@/features/admin/ai/meta-schema";
import {
  mapAiFormatError,
  parseAiFormatResponse,
  type AiFormatErrorKey,
  type AiFormatParseResult,
} from "@/features/admin/studio/ai-format";

export interface AiApplyResult {
  added: number;
  /** Blocks not inserted because the note hit its block limit. */
  dropped: number;
  topic?: string;
  tags?: string[];
}

export interface AiReplyIssues {
  /** Blocks the AI got wrong, left out by the server. */
  invalid: number;
  failedParts: number;
  totalParts: number;
  failedText: string;
}

export type AiChatMessage =
  | { id: string; role: "user"; text: string }
  | { id: string; role: "assistant"; status: "pending" }
  | {
      id: string;
      role: "assistant";
      status: "error";
      errorKey: AiFormatErrorKey;
      /** The notes that failed, so the owner can resend them in one click. */
      retryText: string;
    }
  | ({
      id: string;
      role: "assistant";
      status: "done";
      undone: boolean;
    } & AiApplyResult &
      AiReplyIssues);

async function requestFormat(
  rawNotes: string,
  title: string
): Promise<AiFormatParseResult> {
  try {
    const response = await fetch(ROUTES.apiAiFormat, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(title ? { rawNotes, title } : { rawNotes }),
    });
    const payload: unknown = await response.json().catch(() => null);
    return parseAiFormatResponse(payload);
  } catch {
    return { ok: false, error: mapAiFormatError(null) };
  }
}

export function useAiChat({
  title,
  onResult,
}: {
  title: string;
  onResult: (
    messageId: string,
    blocks: BlockInstance[],
    meta: AiMetaSuggestion | undefined
  ) => AiApplyResult;
}) {
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isPending, startTransition] = useTransition();
  // The reply lands after an await, so read the newest callback (and with it
  // the newest blocks and draft) instead of the one captured at send time.
  const onResultRef = useRef(onResult);
  useLayoutEffect(() => {
    onResultRef.current = onResult;
  });

  function settle(id: string, next: AiChatMessage) {
    setMessages((current) =>
      current.map((message) => (message.id === id ? next : message))
    );
  }

  function send(retryText?: string) {
    const text = (retryText ?? input).trim();
    if (!text || isPending) return;
    const replyId = crypto.randomUUID();
    if (retryText === undefined) setInput("");
    setMessages((current) => [
      ...current,
      ...(retryText === undefined
        ? [{ id: crypto.randomUUID(), role: "user" as const, text }]
        : []),
      { id: replyId, role: "assistant", status: "pending" },
    ]);
    startTransition(async () => {
      const result = await requestFormat(text, title.trim());
      if (!result.ok) {
        settle(replyId, {
          id: replyId,
          role: "assistant",
          status: "error",
          errorKey: result.error,
          retryText: text,
        });
        return;
      }
      const applied = onResultRef.current(replyId, result.blocks, result.meta);
      settle(replyId, {
        id: replyId,
        role: "assistant",
        status: "done",
        undone: false,
        ...applied,
        invalid: result.dropped,
        failedParts: result.failedParts,
        totalParts: result.totalParts,
        failedText: result.failedText,
      });
    });
  }

  function markUndone(id: string) {
    setMessages((current) =>
      current.map((message) =>
        message.id === id && message.role === "assistant" && message.status === "done"
          ? { ...message, undone: true }
          : message
      )
    );
  }

  return {
    messages,
    input,
    setInput,
    send: () => send(),
    retry: (text: string) => send(text),
    isPending,
    markUndone,
  };
}
