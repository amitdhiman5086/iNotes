"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import {
  ChevronRightSquare,
  Code2,
  Columns2,
  FlipVertical,
  Heading2,
  ImageIcon,
  List,
  MessageSquareQuote,
  Pilcrow,
  Shapes,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { blockRegistry, type BlockInstance } from "@/blocks";
import { createDefaultBlock } from "@/features/admin/studio/block-factory";
import { cn } from "@/lib/utils";

const SLASH_ICONS: Record<string, LucideIcon> = {
  heading: Heading2,
  paragraph: Pilcrow,
  list: List,
  code: Code2,
  callout: MessageSquareQuote,
  image: ImageIcon,
  arrow_flow: Workflow,
  sketch: Shapes,
  toggle: ChevronRightSquare,
  columns: Columns2,
  flashcard: FlipVertical,
};

const SLASH_LABEL_KEYS = {
  heading: "slashHeading",
  paragraph: "slashParagraph",
  list: "slashList",
  code: "slashCode",
  callout: "slashCallout",
  image: "slashImage",
  arrow_flow: "slashArrowFlow",
  sketch: "slashSketch",
  toggle: "slashToggle",
  columns: "slashColumns",
  flashcard: "slashFlashcard",
} as const satisfies Record<string, string>;

const SLASH_QUERY_MAX = 40;

export interface SlashOption {
  type: string;
  label: string;
  Icon: LucideIcon;
}

export function useSlashOptions(): SlashOption[] {
  const t = useTranslations("Studio");
  return blockRegistry.list().map((definition) => {
    const key = Object.hasOwn(SLASH_LABEL_KEYS, definition.type)
      ? SLASH_LABEL_KEYS[definition.type as keyof typeof SLASH_LABEL_KEYS]
      : undefined;
    return {
      type: definition.type,
      label: key ? t(key) : definition.label,
      Icon: SLASH_ICONS[definition.type] ?? Pilcrow,
    };
  });
}

function SlashOptionList({
  listboxId,
  options,
  activeIndex,
  onHover,
  onPick,
}: {
  listboxId: string;
  options: SlashOption[];
  activeIndex: number;
  onHover: (index: number) => void;
  onPick: (type: string) => void;
}) {
  const t = useTranslations("Studio");

  return (
    <div
      id={listboxId}
      role="listbox"
      aria-label={t("slashMenuAria")}
      className="z-30 mt-1.5 w-64 rounded-lg border border-border bg-popover p-1.5 shadow-md"
    >
      {options.length === 0 ? (
        <p className="px-2 py-1.5 text-xs text-muted-foreground">
          {t("slashNoMatches")}
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-1.5">
          {options.map((option, index) => {
            const { Icon } = option;
            const highlighted = index === activeIndex;
            return (
              <button
                key={option.type}
                id={`${listboxId}-${option.type}`}
                type="button"
                role="option"
                aria-selected={highlighted}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => onHover(index)}
                onClick={() => onPick(option.type)}
                className={cn(
                  "flex min-h-11 items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-popover-foreground outline-none md:min-h-0",
                  highlighted
                    ? "bg-accent text-accent-foreground"
                    : "hover:bg-secondary"
                )}
              >
                <Icon
                  className="size-4 shrink-0 text-muted-foreground"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className="truncate">{option.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function filterSlashOptions(options: SlashOption[], query: string): SlashOption[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return options;
  return options.filter(
    (option) =>
      option.label.toLowerCase().includes(normalized) ||
      option.type.toLowerCase().includes(normalized)
  );
}

export function SlashMenu({
  query: initialQuery,
  autoFocusFilter,
  onSelect,
  onClose,
}: {
  query: string;
  autoFocusFilter?: boolean;
  onSelect: (block: BlockInstance) => void;
  onClose: (reason?: "escape" | "dismiss") => void;
}) {
  const t = useTranslations("Studio");
  const listboxId = useId();
  const options = useSlashOptions();
  const [filterText, setFilterText] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const filterRef = useRef<HTMLInputElement>(null);

  const effectiveQuery = autoFocusFilter ? filterText : initialQuery;
  const filtered = filterSlashOptions(options, effectiveQuery);
  const clampedIndex =
    filtered.length === 0 ? 0 : Math.min(activeIndex, filtered.length - 1);
  const activeOption = filtered[clampedIndex];

  useEffect(() => {
    if (autoFocusFilter) {
      filterRef.current?.focus();
    }
  }, [autoFocusFilter]);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        onClose("dismiss");
      }
    }
    window.addEventListener("pointerdown", handlePointerDown);
    return () => window.removeEventListener("pointerdown", handlePointerDown);
  }, [onClose]);

  function pick(type: string) {
    const block = createDefaultBlock(blockRegistry, type);
    if (block) onSelect(block);
  }

  function handleFilterKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (filtered.length > 0) setActiveIndex((i) => (i + 1) % filtered.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (filtered.length > 0) {
        setActiveIndex((i) => (i - 1 + filtered.length) % filtered.length);
      }
    } else if (event.key === "Enter" && activeOption) {
      event.preventDefault();
      pick(activeOption.type);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      event.nativeEvent.stopImmediatePropagation();
      onClose("escape");
    }
  }

  return (
    <div ref={containerRef} className="inline-block">
      {autoFocusFilter ? (
        <input
          ref={filterRef}
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls={listboxId}
          aria-activedescendant={
            activeOption ? `${listboxId}-${activeOption.type}` : undefined
          }
          aria-label={t("slashMenuAria")}
          placeholder={t("slashPrompt")}
          value={filterText}
          maxLength={SLASH_QUERY_MAX}
          onChange={(event) => {
            setFilterText(event.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={handleFilterKeyDown}
          className="mb-1 w-64 rounded-md border border-border bg-background px-2.5 py-1.5 text-base text-foreground outline-none placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring max-md:min-h-11 md:text-sm"
        />
      ) : null}
      <SlashOptionList
        listboxId={listboxId}
        options={filtered}
        activeIndex={clampedIndex}
        onHover={setActiveIndex}
        onPick={pick}
      />
    </div>
  );
}

export function SlashInsertLine({
  onInsert,
  inputRef,
}: {
  onInsert: (block: BlockInstance) => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}) {
  const t = useTranslations("Studio");
  const listboxId = useId();
  const options = useSlashOptions();
  const containerRef = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const open = value.startsWith("/");
  const query = open ? value.slice(1) : "";
  const filtered = open ? filterSlashOptions(options, query) : [];
  const clampedIndex =
    filtered.length === 0 ? 0 : Math.min(activeIndex, filtered.length - 1);
  const activeOption = filtered[clampedIndex];

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setValue("");
      }
    }
    window.addEventListener("pointerdown", handlePointerDown);
    return () => window.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  function pick(type: string) {
    const block = createDefaultBlock(blockRegistry, type);
    setValue("");
    setActiveIndex(0);
    if (block) onInsert(block);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!open || event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (filtered.length > 0) setActiveIndex((i) => (i + 1) % filtered.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (filtered.length > 0) {
        setActiveIndex((i) => (i - 1 + filtered.length) % filtered.length);
      }
    } else if (event.key === "Enter" && activeOption) {
      event.preventDefault();
      pick(activeOption.type);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      event.nativeEvent.stopImmediatePropagation();
      setValue("");
      setActiveIndex(0);
    }
  }

  return (
    <div ref={containerRef} className="relative pt-1">
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-activedescendant={
          open && activeOption ? `${listboxId}-${activeOption.type}` : undefined
        }
        value={value}
        maxLength={SLASH_QUERY_MAX}
        aria-label={t("slashPrompt")}
        placeholder={t("slashPrompt")}
        onChange={(event) => {
          setValue(event.target.value);
          setActiveIndex(0);
        }}
        onKeyDown={handleKeyDown}
        className="w-full rounded-md bg-transparent px-1 py-1.5 text-base text-foreground outline-none placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring max-md:min-h-11 md:text-sm"
      />
      {open ? (
        <SlashOptionList
          listboxId={listboxId}
          options={filtered}
          activeIndex={clampedIndex}
          onHover={setActiveIndex}
          onPick={pick}
        />
      ) : null}
    </div>
  );
}
