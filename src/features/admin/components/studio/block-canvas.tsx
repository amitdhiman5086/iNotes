"use client";

import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type KeyboardEvent,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDown, ArrowUp, Plus, Sparkles, Trash2 } from "lucide-react";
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
import {
  BLOCK_MOTION,
  ChildBlocks,
  blockTypeLabel,
} from "@/features/admin/components/studio/child-block-editor";
import { createDefaultBlock } from "@/features/admin/studio/block-factory";
import type { StudioAction } from "@/features/admin/studio/reducer";
import { cn } from "@/lib/utils";

const PREVIEW_LABEL_MAX = 60;

function BlockToolbar({
  block,
  label,
  index,
  total,
  active,
  dispatch,
}: {
  block: BlockInstance;
  label: string;
  index: number;
  total: number;
  active: boolean;
  dispatch: Dispatch<StudioAction>;
}) {
  const t = useTranslations("Studio");

  return (
    <div
      className={cn(
        "absolute -top-3.5 right-2 z-10 flex items-center gap-0.5 rounded-md border border-border bg-card px-1 shadow-xs transition-opacity duration-150",
        active
          ? "opacity-100"
          : "pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100"
      )}
    >
      <span className="px-1.5 text-xs text-muted-foreground">{label}</span>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        className="max-md:size-11"
        disabled={index === 0}
        aria-label={t("moveBlockUpAria", { label })}
        onClick={() => dispatch({ type: "move", id: block.id, direction: -1 })}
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
        onClick={() => dispatch({ type: "move", id: block.id, direction: 1 })}
      >
        <ArrowDown strokeWidth={1.75} />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        className="max-md:size-11"
        aria-label={t("removeBlockAria", { label })}
        onClick={() => dispatch({ type: "remove", id: block.id })}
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
  active,
  onActivate,
  onDeactivate,
  dispatch,
}: {
  block: BlockInstance;
  index: number;
  total: number;
  active: boolean;
  onActivate: () => void;
  onDeactivate: () => void;
  dispatch: Dispatch<StudioAction>;
}) {
  const t = useTranslations("Studio");
  const tBlocks = useTranslations("Blocks");
  const definition = blockRegistry.get(block.type);
  const Editor = definition?.editor;
  const label = blockTypeLabel(tBlocks, block.type);
  const previewRef = useRef<HTMLDivElement>(null);
  const preview = definition?.toPlainText(block).trim().slice(0, PREVIEW_LABEL_MAX);
  const restoreFocus = useRef(false);

  useEffect(() => {
    if (!active && restoreFocus.current) {
      restoreFocus.current = false;
      previewRef.current?.focus();
    }
  }, [active]);

  function close() {
    restoreFocus.current = true;
    onDeactivate();
  }

  function handlePreviewKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onActivate();
    }
  }

  return (
    <div
      data-active={active || undefined}
      onKeyDown={
        active
          ? (event) => {
              if (event.key === "Escape") close();
            }
          : undefined
      }
      className={cn(
        "group relative -mx-3 rounded-lg px-3 py-2 transition-colors duration-150",
        active
          ? "bg-secondary/60 ring-1 ring-border"
          : "hover:bg-secondary/40"
      )}
    >
      <BlockToolbar
        block={block}
        label={label}
        index={index}
        total={total}
        active={active}
        dispatch={dispatch}
      />
      {active ? (
        <div className="space-y-4 pt-3">
          {Editor ? (
            <Editor
              block={block}
              onChange={(next) => dispatch({ type: "update", block: next })}
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              {t("unknownBlockEditor")}
            </p>
          )}
          {definition?.supportsChildren ? (
            <ChildBlocks block={block} dispatch={dispatch} />
          ) : null}
          <div className="flex justify-end">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={close}
              className="min-w-[72px] justify-center"
            >
              {t("doneEditing")}
            </Button>
          </div>
        </div>
      ) : (
        <div
          ref={previewRef}
          role="button"
          tabIndex={0}
          aria-label={
            preview
              ? t("editBlockPreviewAria", { label, preview })
              : t("editBlockAria", { label })
          }
          onClick={onActivate}
          onKeyDown={handlePreviewKey}
          className="cursor-text rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <div inert>
            <BlockRenderer blocks={[block]} />
          </div>
        </div>
      )}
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
  const tBlocks = useTranslations("Blocks");
  const [open, setOpen] = useState(false);
  const options = blockRegistry.list().map((definition) => ({
    type: definition.type,
    label: blockTypeLabel(tBlocks, definition.type),
  }));

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={cn("text-muted-foreground", className)}
          />
        }
      >
        <Plus className="size-4" strokeWidth={1.75} />
        {t("addBlock")}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-2">
        <PopoverHeader className="px-2 pt-1">
          <PopoverTitle className="text-xs font-normal text-muted-foreground">
            {t("addBlockMenuTitle")}
          </PopoverTitle>
        </PopoverHeader>
        <div className="grid grid-cols-2 gap-1">
          {options.map((option) => (
            <Button
              key={option.type}
              type="button"
              variant="ghost"
              size="sm"
              className="justify-start"
              onClick={() => {
                const block = createDefaultBlock(blockRegistry, option.type);
                setOpen(false);
                if (block) onAdd(block);
              }}
            >
              {option.label}
            </Button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

const BULK_STAGGER_S = 0.04;

function useBlockLayoutMotion(
  blocks: readonly BlockInstance[],
  activeId: string | null
) {
  const orderKey = blocks.map((block) => block.id).join("|");
  const [seen, setSeen] = useState({
    orderKey,
    activeId,
    count: blocks.length,
  });
  const [motionState, setMotionState] = useState<{
    animateLayout: boolean;
    staggerFrom: number | null;
  }>({ animateLayout: false, staggerFrom: null });

  if (seen.orderKey !== orderKey || seen.activeId !== activeId) {
    setSeen({ orderKey, activeId, count: blocks.length });
    setMotionState(
      seen.orderKey !== orderKey
        ? {
            animateLayout: true,
            staggerFrom: blocks.length - seen.count > 1 ? seen.count : null,
          }
        : { animateLayout: false, staggerFrom: null }
    );
  }

  return motionState;
}

export function BlockCanvas({
  blocks,
  activeId,
  onActiveChange,
  onOpenAi,
  dispatch,
}: {
  blocks: readonly BlockInstance[];
  activeId: string | null;
  onActiveChange: (id: string | null) => void;
  onOpenAi: () => void;
  dispatch: Dispatch<StudioAction>;
}) {
  const t = useTranslations("Studio");
  const { animateLayout, staggerFrom } = useBlockLayoutMotion(
    blocks,
    activeId
  );

  function handleAdd(block: BlockInstance) {
    dispatch({ type: "add", block });
    onActiveChange(block.id);
  }

  if (blocks.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border px-6 py-10 text-center">
        <p className="font-hand text-2xl font-bold text-foreground">
          {t("canvasEmptyTitle")}
        </p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
          {t("canvasEmptyBody")}
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <Button type="button" onClick={onOpenAi}>
            <Sparkles className="size-4" strokeWidth={1.75} />
            {t("canvasEmptyAiAction")}
          </Button>
          <AddBlockMenu onAdd={handleAdd} />
        </div>
      </div>
    );
  }

  return (
    <div className="relative space-y-2">
      <AnimatePresence initial={false} mode="popLayout">
        {blocks.map((block, index) => (
          <motion.div
            key={block.id}
            {...BLOCK_MOTION}
            layout={animateLayout ? "position" : false}
            transition={{
              ...BLOCK_MOTION.transition,
              delay:
                staggerFrom !== null && index >= staggerFrom
                  ? (index - staggerFrom) * BULK_STAGGER_S
                  : 0,
            }}
          >
            <CanvasBlock
              block={block}
              index={index}
              total={blocks.length}
              active={block.id === activeId}
              onActivate={() => onActiveChange(block.id)}
              onDeactivate={() => onActiveChange(null)}
              dispatch={dispatch}
            />
          </motion.div>
        ))}
      </AnimatePresence>
      <AddBlockMenu onAdd={handleAdd} className="-ml-2" />
    </div>
  );
}
