"use client";

import {
  useRef,
  useState,
  type Dispatch,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { blockRegistry, type BlockInstance } from "@/blocks";
import { BlockRenderer } from "@/blocks/renderer";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { NOTE_LIMITS } from "@/config/constants";
import {
  BLOCK_MOTION,
  blockTypeLabel,
} from "@/features/admin/components/studio/child-block-editor";
import { EditableDiagram } from "@/features/admin/components/studio/editable-diagram";
import {
  INLINE_EDITABLE_TYPES,
  InlineBlockEditor,
} from "@/features/admin/components/studio/inline-block-editor";
import {
  SlashInsertLine,
  SlashMenu,
  useSlashOptions,
} from "@/features/admin/components/studio/slash-menu";
import { createDefaultBlock } from "@/features/admin/studio/block-factory";
import type { StudioAction } from "@/features/admin/studio/reducer";
import { cn } from "@/lib/utils";

const PREVIEW_LABEL_MAX = 60;
const DIAGRAM_TYPES = new Set(["arrow_flow", "sketch"]);

function BlockToolbar({
  block,
  label,
  index,
  total,
  selected,
  onInspect,
  onDragStart,
  onDragEnd,
  onMove,
  onRemove,
}: {
  block: BlockInstance;
  label: string;
  index: number;
  total: number;
  selected: boolean;
  onInspect: () => void;
  onDragStart: () => void;
  onDragEnd: () => void;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
}) {
  const t = useTranslations("Studio");

  return (
    <div
      className={cn(
        "absolute -top-3.5 right-2 z-20 flex max-w-[calc(100%-1rem)] items-center gap-0.5 rounded-md border border-border bg-card px-1 shadow-xs",
        selected
          ? "opacity-100"
          : "pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100"
      )}
      onClick={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        draggable
        aria-label={t("dragBlockAria", { label })}
        onDragStart={(event) => {
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", block.id);
          onDragStart();
        }}
        onDragEnd={onDragEnd}
        className="flex size-6 cursor-grab items-center justify-center rounded text-muted-foreground hover:text-foreground active:cursor-grabbing max-md:size-11"
      >
        <GripVertical className="size-3.5" strokeWidth={1.75} />
      </button>
      <span className="hidden px-1 text-xs text-muted-foreground sm:inline">
        {label}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        className="max-md:size-11"
        aria-label={t("inspectBlockAria", { label })}
        onClick={onInspect}
      >
        <SlidersHorizontal strokeWidth={1.75} />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        className="max-md:size-11"
        disabled={index === 0}
        aria-label={t("moveBlockUpAria", { label })}
        onClick={() => onMove(-1)}
      >
        <ArrowUp strokeWidth={1.75} />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        className="max-md:size-11"
        disabled={index === total - 1}
        aria-label={t("moveBlockDownAria", { label })}
        onClick={() => onMove(1)}
      >
        <ArrowDown strokeWidth={1.75} />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        className="max-md:size-11"
        aria-label={t("removeBlockAria", { label })}
        onClick={onRemove}
      >
        <Trash2 strokeWidth={1.75} />
      </Button>
    </div>
  );
}

function CanvasBlock({
  block,
  index,
  total,
  selected,
  editing,
  slashOpen,
  wrapperRef,
  onSelect,
  onStartEdit,
  onExitEdit,
  onInspect,
  onOpenSlash,
  onCloseSlash,
  onDismissSlash,
  onInsertAfter,
  onNavigate,
  onMoveKeyboard,
  onMovePointer,
  onRemove,
  onDragStart,
  onDragEnd,
  onDropOn,
  onUpdate,
}: {
  block: BlockInstance;
  index: number;
  total: number;
  selected: boolean;
  editing: boolean;
  slashOpen: boolean;
  wrapperRef: (el: HTMLDivElement | null) => void;
  onSelect: () => void;
  onStartEdit: () => void;
  onExitEdit: () => void;
  onInspect: () => void;
  onOpenSlash: () => void;
  onCloseSlash: (reason?: "escape" | "dismiss") => void;
  onDismissSlash: () => void;
  onInsertAfter: (next: BlockInstance) => void;
  onNavigate: (direction: -1 | 1) => void;
  onMoveKeyboard: (direction: -1 | 1) => void;
  onMovePointer: (direction: -1 | 1) => void;
  onRemove: (viaKeyboard: boolean) => void;
  onDragStart: () => void;
  onDragEnd: () => void;
  onDropOn: () => void;
  onUpdate: (next: BlockInstance) => void;
}) {
  const t = useTranslations("Studio");
  const tBlocks = useTranslations("Blocks");
  const definition = blockRegistry.get(block.type);
  const label = blockTypeLabel(tBlocks, block.type);
  const preview = definition?.toPlainText(block).trim().slice(0, PREVIEW_LABEL_MAX);
  const isInline = INLINE_EDITABLE_TYPES.has(block.type);
  const isDiagram = DIAGRAM_TYPES.has(block.type);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;

    if (event.altKey && event.key === "ArrowUp") {
      event.preventDefault();
      onMoveKeyboard(-1);
      return;
    }
    if (event.altKey && event.key === "ArrowDown") {
      event.preventDefault();
      onMoveKeyboard(1);
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      onNavigate(1);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      onNavigate(-1);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (isInline) {
        onStartEdit();
      } else {
        onInspect();
      }
      return;
    }
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      onRemove(true);
      return;
    }
    if (event.key === "/") {
      event.preventDefault();
      onOpenSlash();
      return;
    }
    if (event.key === "Escape" && selected) {
      event.preventDefault();
      onExitEdit();
    }
  }

  return (
    <div>
      <div
        ref={wrapperRef}
        role="group"
        tabIndex={0}
        data-block-id={block.id}
        data-selected={selected || undefined}
        aria-label={
          preview
            ? t("editBlockPreviewAria", { label, preview })
            : t("editBlockAria", { label })
        }
        onClick={() => {
          if (selected && isInline && !editing) {
            onStartEdit();
          } else {
            onSelect();
          }
        }}
        onDoubleClick={() => {
          if (isInline && !editing) {
            onSelect();
            onStartEdit();
          }
        }}
        onKeyDown={handleKeyDown}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          onDropOn();
        }}
        className={cn(
          "group relative -mx-3 rounded-lg px-3 py-1.5 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          selected
            ? "bg-secondary/35 ring-2 ring-primary/70"
            : "hover:bg-secondary/25"
        )}
      >
        <BlockToolbar
          block={block}
          label={label}
          index={index}
          total={total}
          selected={selected}
          onInspect={onInspect}
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
          onMove={onMovePointer}
          onRemove={() => onRemove(false)}
        />

        {editing && isInline ? (
          <InlineBlockEditor
            block={block}
            onChange={onUpdate}
            onSlash={onOpenSlash}
            onExit={onExitEdit}
          />
        ) : isDiagram ? (
          <EditableDiagram
            block={block}
            selected={selected}
            onSelect={onSelect}
            onChange={onUpdate}
          />
        ) : (
          <div inert>
            <BlockRenderer blocks={[block]} />
          </div>
        )}
      </div>

      {slashOpen ? (
        <div className="pl-1">
          <SlashMenu
            query=""
            autoFocusFilter
            onSelect={(next) => {
              onDismissSlash();
              onInsertAfter(next);
            }}
            onClose={onCloseSlash}
          />
        </div>
      ) : null}
    </div>
  );
}

function AddBlockMenu({
  onAdd,
  className,
}: {
  onAdd: (block: BlockInstance) => void;
  className?: string;
}) {
  const t = useTranslations("Studio");
  const [open, setOpen] = useState(false);
  const options = useSlashOptions();

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={cn("text-muted-foreground max-md:min-h-11", className)}
          />
        }
      >
        <Plus className="size-4" strokeWidth={1.75} />
        {t("addBlock")}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-2">
        <PopoverHeader className="px-2 pt-1">
          <PopoverTitle className="text-xs font-normal text-muted-foreground">
            {t("addBlockMenuTitle")}
          </PopoverTitle>
        </PopoverHeader>
        <div className="grid grid-cols-2 gap-1.5">
          {options.map(({ type, label, Icon }) => (
            <Button
              key={type}
              type="button"
              variant="ghost"
              size="sm"
              className="justify-start gap-2 max-md:min-h-11"
              onClick={() => {
                const block = createDefaultBlock(blockRegistry, type);
                setOpen(false);
                if (block) onAdd(block);
              }}
            >
              <Icon className="size-4 text-muted-foreground" strokeWidth={1.75} />
              {label}
            </Button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function BlockCanvas({
  blocks,
  selectedId,
  onSelectChange,
  onInspect,
  onCloseInspector,
  onOpenAi,
  blockRefs: externalBlockRefs,
  dispatch,
}: {
  blocks: readonly BlockInstance[];
  selectedId: string | null;
  onSelectChange: (id: string | null) => void;
  onInspect: (id: string) => void;
  onCloseInspector?: () => void;
  onOpenAi: () => void;
  blockRefs?: RefObject<Record<string, HTMLDivElement | null>>;
  dispatch: Dispatch<StudioAction>;
}) {
  const t = useTranslations("Studio");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [slashAfterId, setSlashAfterId] = useState<string | null>(null);
  const [animateLayout, setAnimateLayout] = useState(false);
  const internalBlockRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const blockRefs = externalBlockRefs ?? internalBlockRefs;
  const slashInputRef = useRef<HTMLInputElement>(null);
  const dragIdRef = useRef<string | null>(null);

  function focusBlock(id: string) {
    requestAnimationFrame(() => blockRefs.current[id]?.focus());
  }

  function insertBlock(block: BlockInstance, afterId?: string) {
    if (blocks.length >= NOTE_LIMITS.blocksMax) return;
    setAnimateLayout(false);
    dispatch({ type: "add", block, afterId });
    onSelectChange(block.id);
    if (INLINE_EDITABLE_TYPES.has(block.type)) {
      onCloseInspector?.();
      setEditingId(block.id);
    } else {
      setEditingId(null);
      onInspect(block.id);
    }
  }

  function handleNavigate(index: number, direction: -1 | 1) {
    setEditingId(null);
    const targetIndex = index + direction;
    if (targetIndex < 0) return;
    if (targetIndex >= blocks.length) {
      onSelectChange(null);
      slashInputRef.current?.focus();
      return;
    }
    const target = blocks[targetIndex];
    onSelectChange(target.id);
    focusBlock(target.id);
  }

  function handleRemove(index: number, id: string, viaKeyboard: boolean) {
    setAnimateLayout(!viaKeyboard);
    if (editingId === id) setEditingId(null);
    if (slashAfterId === id) setSlashAfterId(null);
    dispatch({ type: "remove", id });
    const nextTarget = blocks[index + 1] ?? blocks[index - 1] ?? null;
    if (nextTarget) {
      onSelectChange(nextTarget.id);
      if (viaKeyboard) focusBlock(nextTarget.id);
    } else {
      onSelectChange(null);
      if (viaKeyboard) requestAnimationFrame(() => slashInputRef.current?.focus());
    }
  }

  if (blocks.length === 0) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-dashed border-border px-6 py-10 text-center">
          <p className="font-hand text-2xl font-bold text-foreground">
            {t("canvasEmptyTitle")}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <Button type="button" onClick={onOpenAi} className="max-md:min-h-11">
              <Sparkles className="size-4" strokeWidth={1.75} />
              {t("canvasEmptyAiAction")}
            </Button>
            <AddBlockMenu onAdd={(block) => insertBlock(block)} />
          </div>
        </div>
        <SlashInsertLine
          inputRef={slashInputRef}
          onInsert={(block) => insertBlock(block)}
        />
      </div>
    );
  }

  return (
    <div role="region" aria-label={t("blockListAria")} className="relative space-y-2">
      <AnimatePresence initial={false} mode="popLayout">
        {blocks.map((block, index) => (
          <motion.div
            key={block.id}
            initial={animateLayout ? BLOCK_MOTION.initial : false}
            animate={BLOCK_MOTION.animate}
            exit={animateLayout ? BLOCK_MOTION.exit : undefined}
            layout={animateLayout ? "position" : false}
            transition={BLOCK_MOTION.transition}
          >
            <CanvasBlock
              block={block}
              index={index}
              total={blocks.length}
              selected={block.id === selectedId}
              editing={block.id === editingId}
              slashOpen={slashAfterId === block.id}
              wrapperRef={(el) => {
                blockRefs.current[block.id] = el;
              }}
              onSelect={() => {
                if (editingId && editingId !== block.id) setEditingId(null);
                onSelectChange(block.id);
              }}
              onStartEdit={() => {
                onCloseInspector?.();
                onSelectChange(block.id);
                setEditingId(block.id);
              }}
              onExitEdit={() => {
                if (editingId === block.id) {
                  setEditingId(null);
                  focusBlock(block.id);
                } else {
                  onSelectChange(null);
                }
              }}
              onInspect={() => {
                setEditingId(null);
                onSelectChange(block.id);
                onInspect(block.id);
              }}
              onOpenSlash={() => {
                setEditingId(null);
                setSlashAfterId(block.id);
              }}
              onCloseSlash={(reason) => {
                setSlashAfterId(null);
                if (reason === "escape") {
                  focusBlock(block.id);
                }
              }}
              onDismissSlash={() => setSlashAfterId(null)}
              onInsertAfter={(next) => insertBlock(next, block.id)}
              onNavigate={(dir) => handleNavigate(index, dir)}
              onMoveKeyboard={(dir) => {
                setAnimateLayout(false);
                dispatch({ type: "move", id: block.id, direction: dir });
                focusBlock(block.id);
              }}
              onMovePointer={(dir) => {
                setAnimateLayout(true);
                dispatch({ type: "move", id: block.id, direction: dir });
              }}
              onRemove={(viaKeyboard) => handleRemove(index, block.id, viaKeyboard)}
              onDragStart={() => {
                dragIdRef.current = block.id;
              }}
              onDragEnd={() => {
                dragIdRef.current = null;
              }}
              onDropOn={() => {
                const dragged = dragIdRef.current;
                dragIdRef.current = null;
                if (!dragged || dragged === block.id) return;
                setAnimateLayout(true);
                dispatch({ type: "reorder", id: dragged, targetId: block.id });
              }}
              onUpdate={(next) => dispatch({ type: "update", block: next })}
            />
          </motion.div>
        ))}
      </AnimatePresence>
      <SlashInsertLine
        inputRef={slashInputRef}
        onInsert={(block) => insertBlock(block)}
      />
      <AddBlockMenu onAdd={(block) => insertBlock(block)} className="-ml-2" />
    </div>
  );
}
