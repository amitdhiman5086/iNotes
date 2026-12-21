"use client";

import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";
import { Info, Lightbulb, Plus, ShieldCheck, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import type { BlockInstance } from "@/blocks";
import { calloutPropsSchema } from "@/blocks/definitions/callout";
import { headingPropsSchema } from "@/blocks/definitions/heading";
import { listPropsSchema } from "@/blocks/definitions/list";
import { paragraphPropsSchema } from "@/blocks/definitions/paragraph";
import {
  richTextToPlainText,
  type RichTextSpans,
} from "@/blocks/definitions/rich-text";
import { togglePropsSchema } from "@/blocks/definitions/toggle";
import { BlockRenderer } from "@/blocks/renderer";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { BLOCK_LIMITS } from "@/config/constants";
import {
  serializeNodesToSpans,
  spansToEditableHtml,
} from "@/features/admin/components/studio/rich-span-serialize";
import { cn } from "@/lib/utils";

const HEADING_INPUT_CLASSES = {
  1: "mt-7 mb-2 font-hand text-3xl font-bold leading-snug text-primary",
  2: "mt-5 mb-1 font-hand text-2xl font-bold text-foreground",
  3: "mt-4 mb-1 font-hand text-xl font-bold text-foreground",
} as const;

const CALLOUT_STYLES = {
  example: {
    Icon: Lightbulb,
    headingKey: "calloutExampleHeading",
    className: "border-inotes-example-border bg-inotes-example-bg",
    titleClassName: "",
  },
  factcheck: {
    Icon: ShieldCheck,
    headingKey: "calloutFactcheckHeading",
    className: "border-inotes-fact-border bg-inotes-fact-bg",
    titleClassName: "text-inotes-secondary-ink",
  },
  tip: {
    Icon: Info,
    headingKey: "calloutTipHeading",
    className: "border-border bg-muted",
    titleClassName: "",
  },
  warning: {
    Icon: TriangleAlert,
    headingKey: "calloutWarningHeading",
    className: "border-destructive/40 bg-destructive/5",
    titleClassName: "text-destructive",
  },
} as const;

function insertPlainTextAtSelection(text: string) {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return;
  const range = selection.getRangeAt(0);
  range.deleteContents();
  const textNode = document.createTextNode(text);
  range.insertNode(textNode);
  range.setStartAfter(textNode);
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
}

function RichTextInlineInput({
  spans,
  ariaLabel,
  className,
  autoFocus = true,
  onCommit,
  onSlash,
  onExit,
  onKeyDownExtra,
}: {
  spans: RichTextSpans;
  ariaLabel: string;
  className?: string;
  autoFocus?: boolean;
  onCommit: (next: RichTextSpans) => boolean;
  onSlash?: () => void;
  onExit: () => void;
  onKeyDownExtra?: (
    event: KeyboardEvent<HTMLElement>,
    plainText: string
  ) => boolean | void;
}) {
  const [simpleSingle] = useState(
    () => spans.length === 1 && !spans[0].emphasis
  );
  const [draft, setDraft] = useState(() => richTextToPlainText(spans));
  const [isEmpty, setIsEmpty] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const editableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (simpleSingle) {
      if (autoFocus) textareaRef.current?.focus();
    } else if (editableRef.current) {
      editableRef.current.innerHTML = spansToEditableHtml(spans);
      if (autoFocus) editableRef.current.focus();
    }
    // Mount-only seed so caret does not jump while typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (autoFocus) {
      if (simpleSingle) textareaRef.current?.focus();
      else editableRef.current?.focus();
    }
    // simpleSingle is frozen on mount; focus only tracks autoFocus updates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFocus]);

  function handlePaste(event: ClipboardEvent<HTMLDivElement>) {
    event.preventDefault();
    const plain = event.clipboardData.getData("text/plain");
    if (!plain) return;
    const currentLen = event.currentTarget.textContent?.length ?? 0;
    const selectedLen = window.getSelection()?.toString().length ?? 0;
    const remaining = Math.max(
      0,
      BLOCK_LIMITS.spanTextMax - (currentLen - selectedLen)
    );
    if (remaining === 0) return;
    insertPlainTextAtSelection(plain.slice(0, remaining));
    const el = event.currentTarget;
    const text = el.textContent ?? "";
    const next = serializeNodesToSpans(el.childNodes);
    const empty = next.length === 0 || text.trim().length === 0;
    setIsEmpty(empty);
    if (!empty) onCommit(next);
  }

  if (simpleSingle) {
    return (
      <textarea
        ref={textareaRef}
        rows={1}
        value={draft}
        maxLength={BLOCK_LIMITS.spanTextMax}
        aria-label={ariaLabel}
        aria-invalid={isEmpty || undefined}
        onClick={(event) => event.stopPropagation()}
        onChange={(event) => {
          const next = event.target.value;
          if (next === "/" && onSlash) {
            setDraft("");
            onSlash();
            return;
          }
          setDraft(next);
          const empty = next.trim().length === 0;
          setIsEmpty(empty);
          if (!empty) {
            onCommit([{ text: next }]);
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            event.nativeEvent.stopImmediatePropagation();
            onExit();
            return;
          }
          if (onKeyDownExtra?.(event, draft)) return;
        }}
        className={cn(
          "field-sizing-content w-full resize-none rounded bg-transparent outline-none",
          isEmpty && "ring-1 ring-destructive",
          className
        )}
      />
    );
  }

  return (
    <div
      ref={editableRef}
      role="textbox"
      aria-multiline="true"
      aria-label={ariaLabel}
      aria-invalid={isEmpty || undefined}
      contentEditable
      suppressContentEditableWarning
      onClick={(event) => event.stopPropagation()}
      onPaste={handlePaste}
      onBeforeInput={(event) => {
        const inputType = event.nativeEvent.inputType;
        if (inputType && !inputType.startsWith("insert")) return;
        const len = event.currentTarget.textContent?.length ?? 0;
        const selectedLen = window.getSelection()?.toString().length ?? 0;
        if (len - selectedLen >= BLOCK_LIMITS.spanTextMax) {
          event.preventDefault();
        }
      }}
      onInput={(event) => {
        const el = event.currentTarget;
        const text = el.textContent ?? "";
        if (text === "/" && onSlash) {
          el.textContent = "";
          onSlash();
          return;
        }
        const next = serializeNodesToSpans(el.childNodes);
        const empty = next.length === 0 || text.trim().length === 0;
        setIsEmpty(empty);
        if (!empty) {
          onCommit(next);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          event.nativeEvent.stopImmediatePropagation();
          onExit();
          return;
        }
        const plain = event.currentTarget.textContent ?? "";
        if (onKeyDownExtra?.(event, plain)) return;
      }}
      className={cn(
        "min-h-[1.5em] whitespace-pre-wrap rounded outline-none",
        isEmpty && "ring-1 ring-destructive",
        className
      )}
    />
  );
}

function HeadingInlineEditor({
  block,
  onChange,
  onExit,
}: {
  block: BlockInstance;
  onChange: (next: BlockInstance) => void;
  onExit: () => void;
}) {
  const t = useTranslations("Studio");
  const parsed = headingPropsSchema.safeParse(block.props);
  const initialText = parsed.success ? parsed.data.text : "";
  const level = parsed.success ? parsed.data.level : 2;
  const [draft, setDraft] = useState(initialText);
  const [isEmpty, setIsEmpty] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    ref.current?.focus();
    const len = ref.current?.value.length ?? 0;
    ref.current?.setSelectionRange(len, len);
  }, []);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={draft}
      maxLength={BLOCK_LIMITS.headingMax}
      aria-label={t("inlineHeadingAria")}
      aria-invalid={isEmpty || undefined}
      onClick={(event) => event.stopPropagation()}
      onChange={(event) => {
        const text = event.target.value.replace(/\n/g, " ");
        setDraft(text);
        const next = headingPropsSchema.safeParse({ ...block.props, text });
        setIsEmpty(!next.success);
        if (next.success) onChange({ ...block, props: next.data });
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" || event.key === "Enter") {
          event.preventDefault();
          event.stopPropagation();
          if (event.key === "Escape") {
            event.nativeEvent.stopImmediatePropagation();
          }
          onExit();
        }
      }}
      className={cn(
        "field-sizing-content w-full resize-none rounded bg-transparent outline-none",
        isEmpty && "ring-1 ring-destructive",
        HEADING_INPUT_CLASSES[level]
      )}
    />
  );
}

function ListInlineEditor({
  block,
  onChange,
  onExit,
}: {
  block: BlockInstance;
  onChange: (next: BlockInstance) => void;
  onExit: () => void;
}) {
  const t = useTranslations("Studio");
  const tEditor = useTranslations("BlockEditor");
  const parsed = listPropsSchema.safeParse(block.props);
  const initialCount = parsed.success ? parsed.data.items.length : 0;
  const [itemKeys, setItemKeys] = useState<string[]>(() =>
    Array.from({ length: initialCount }, () => crypto.randomUUID())
  );
  const [focusIndex, setFocusIndex] = useState(0);

  if (!parsed.success) return null;

  const { ordered, items } = parsed.data;
  const Tag = ordered ? "ol" : "ul";
  const keys =
    itemKeys.length === items.length
      ? itemKeys
      : items.map((_, i) => itemKeys[i] ?? `item-${i}`);

  function commitItems(nextItems: RichTextSpans[], nextKeys?: string[]) {
    const valid = listPropsSchema.safeParse({ ordered, items: nextItems });
    if (valid.success) {
      if (nextKeys) setItemKeys(nextKeys);
      onChange({ ...block, props: valid.data });
      return true;
    }
    return false;
  }

  return (
    <div className="space-y-2">
      <Tag
        className={cn(
          "max-w-[68ch] space-y-1.5 pl-6 text-base leading-relaxed text-foreground",
          ordered ? "list-decimal" : "list-disc"
        )}
      >
        {items.map((item, idx) => (
          <li key={keys[idx]}>
            <RichTextInlineInput
              spans={item}
              autoFocus={idx === focusIndex}
              ariaLabel={t("inlineListItemAria", { n: idx + 1 })}
              onCommit={(nextItem) =>
                commitItems(items.map((entry, i) => (i === idx ? nextItem : entry)))
              }
              onExit={onExit}
              onKeyDownExtra={(event, plainText) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  if (items.length < BLOCK_LIMITS.listItemsMax) {
                    const nextItems = [
                      ...items.slice(0, idx + 1),
                      [{ text: tEditor("newItemText") }],
                      ...items.slice(idx + 1),
                    ];
                    const nextKeys = [
                      ...keys.slice(0, idx + 1),
                      crypto.randomUUID(),
                      ...keys.slice(idx + 1),
                    ];
                    if (commitItems(nextItems, nextKeys)) {
                      setFocusIndex(idx + 1);
                    }
                  }
                  return true;
                }
                if (event.key === "Backspace" && plainText === "" && items.length > 1) {
                  event.preventDefault();
                  const nextItems = items.filter((_, i) => i !== idx);
                  const nextKeys = keys.filter((_, i) => i !== idx);
                  if (commitItems(nextItems, nextKeys)) {
                    setFocusIndex(Math.max(0, idx - 1));
                  }
                  return true;
                }
                return false;
              }}
            />
          </li>
        ))}
      </Tag>
      {items.length < BLOCK_LIMITS.listItemsMax ? (
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={(event) => {
            event.stopPropagation();
            const nextKeys = [...keys, crypto.randomUUID()];
            if (commitItems([...items, [{ text: tEditor("newItemText") }]], nextKeys)) {
              setFocusIndex(items.length);
            }
          }}
          className="ml-4 text-muted-foreground max-md:min-h-11"
        >
          <Plus className="size-3.5" strokeWidth={1.75} />
          {t("addListItem")}
        </Button>
      ) : null}
    </div>
  );
}

function CalloutInlineEditor({
  block,
  onChange,
  onExit,
}: {
  block: BlockInstance;
  onChange: (next: BlockInstance) => void;
  onExit: () => void;
}) {
  const t = useTranslations("Studio");
  const tBlocks = useTranslations("Blocks");
  const parsed = calloutPropsSchema.safeParse(block.props);
  const [titleDraft, setTitleDraft] = useState(
    parsed.success ? (parsed.data.title ?? "") : ""
  );
  if (!parsed.success) return null;

  const { variant, text } = parsed.data;
  const { Icon, headingKey, className, titleClassName } = CALLOUT_STYLES[variant];

  return (
    <Alert role="note" className={className}>
      <Icon strokeWidth={1.75} aria-hidden="true" />
      <AlertTitle className={cn("font-hand text-lg font-bold text-foreground", titleClassName)}>
        <input
          type="text"
          value={titleDraft}
          placeholder={tBlocks(headingKey)}
          maxLength={BLOCK_LIMITS.titleMax}
          aria-label={t("inlineCalloutTitleAria")}
          onClick={(event) => event.stopPropagation()}
          onChange={(event) => {
            const val = event.target.value;
            setTitleDraft(val);
            const next = calloutPropsSchema.safeParse(
              val.trim() ? { variant, text, title: val } : { variant, text }
            );
            if (next.success) onChange({ ...block, props: next.data });
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              event.stopPropagation();
              event.nativeEvent.stopImmediatePropagation();
              onExit();
            }
          }}
          className="w-full bg-transparent outline-none placeholder:text-muted-foreground"
        />
      </AlertTitle>
      <AlertDescription className="w-full text-base leading-relaxed text-foreground">
        <RichTextInlineInput
          spans={text}
          ariaLabel={t("inlineCalloutTextAria")}
          onCommit={(nextText) => {
            const valid = calloutPropsSchema.safeParse({
              ...parsed.data,
              text: nextText,
            });
            if (!valid.success) return false;
            onChange({ ...block, props: valid.data });
            return true;
          }}
          onExit={onExit}
        />
      </AlertDescription>
    </Alert>
  );
}

function ToggleInlineEditor({
  block,
  onChange,
  onExit,
}: {
  block: BlockInstance;
  onChange: (next: BlockInstance) => void;
  onExit: () => void;
}) {
  const t = useTranslations("Studio");
  const parsed = togglePropsSchema.safeParse(block.props);
  const [summaryDraft, setSummaryDraft] = useState(
    parsed.success ? parsed.data.summary : ""
  );
  const [isEmpty, setIsEmpty] = useState(false);
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    ref.current?.focus();
  }, []);

  return (
    <div className="rounded-lg border border-border bg-card">
      <div className="px-3 py-2">
        <input
          ref={ref}
          type="text"
          value={summaryDraft}
          maxLength={BLOCK_LIMITS.titleMax}
          aria-label={t("inlineToggleSummaryAria")}
          aria-invalid={isEmpty || undefined}
          onClick={(event) => event.stopPropagation()}
          onChange={(event) => {
            const summary = event.target.value;
            setSummaryDraft(summary);
            const next = togglePropsSchema.safeParse({ summary });
            setIsEmpty(!next.success);
            if (next.success) onChange({ ...block, props: next.data });
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape" || event.key === "Enter") {
              event.preventDefault();
              event.stopPropagation();
              if (event.key === "Escape") {
                event.nativeEvent.stopImmediatePropagation();
              }
              onExit();
            }
          }}
          className={cn(
            "w-full rounded bg-transparent font-hand text-lg font-bold text-foreground outline-none",
            isEmpty && "ring-1 ring-destructive"
          )}
        />
      </div>
      {block.children?.length ? (
        <div inert className="space-y-4 px-3 pb-3 pt-1">
          <BlockRenderer blocks={block.children} />
        </div>
      ) : null}
    </div>
  );
}

export const INLINE_EDITABLE_TYPES = new Set([
  "heading",
  "paragraph",
  "list",
  "callout",
  "toggle",
]);

export function InlineBlockEditor({
  block,
  onChange,
  onSlash,
  onExit,
}: {
  block: BlockInstance;
  onChange: (next: BlockInstance) => void;
  onSlash: (blockId: string) => void;
  onExit: () => void;
}) {
  const t = useTranslations("Studio");

  switch (block.type) {
    case "heading":
      return (
        <HeadingInlineEditor block={block} onChange={onChange} onExit={onExit} />
      );
    case "paragraph": {
      const parsed = paragraphPropsSchema.safeParse(block.props);
      if (!parsed.success) return null;
      return (
        <RichTextInlineInput
          spans={parsed.data.text}
          ariaLabel={t("inlineParagraphAria")}
          className="max-w-[68ch] text-base leading-relaxed text-foreground"
          onCommit={(text) => {
            const next = paragraphPropsSchema.safeParse({ text });
            if (!next.success) return false;
            onChange({ ...block, props: next.data });
            return true;
          }}
          onSlash={() => onSlash(block.id)}
          onExit={onExit}
        />
      );
    }
    case "list":
      return <ListInlineEditor block={block} onChange={onChange} onExit={onExit} />;
    case "callout":
      return (
        <CalloutInlineEditor block={block} onChange={onChange} onExit={onExit} />
      );
    case "toggle":
      return (
        <ToggleInlineEditor block={block} onChange={onChange} onExit={onExit} />
      );
    default:
      return null;
  }
}
