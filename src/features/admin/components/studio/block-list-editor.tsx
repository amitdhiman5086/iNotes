"use client";

import type { Dispatch } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { blockRegistry } from "@/blocks";
import type { BlockInstance } from "@/blocks";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BLOCK_NESTING } from "@/config/constants";
import { INOTES_THEME } from "@/config/theme";
import { createDefaultBlock } from "@/features/admin/studio/block-factory";
import { blockTypeMessageKey } from "@/features/admin/studio/type-label";
import type { StudioAction } from "@/features/admin/studio/reducer";

const BLOCK_MOTION = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
  transition: {
    duration: INOTES_THEME.motion.fastMs / 1000,
    ease: INOTES_THEME.motion.ease,
  },
} as const;

function blockTypeLabel(
  t: { has: (key: string) => boolean; (key: string): string },
  type: string
): string {
  const key = blockTypeMessageKey(type);
  return t.has(key) ? t(key) : type;
}

function BlockCard({
  block,
  index,
  total,
  dispatch,
}: {
  block: BlockInstance;
  index: number;
  total: number;
  dispatch: Dispatch<StudioAction>;
}) {
  const t = useTranslations("Studio");
  const tBlocks = useTranslations("Blocks");
  const definition = blockRegistry.get(block.type);
  const Editor = definition?.editor;
  const label = blockTypeLabel(tBlocks, block.type);

  return (
    <Card size="sm">
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <Badge variant="secondary" className="min-w-[76px] justify-center">
          {label}
        </Badge>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={index === 0}
            aria-label={t("moveBlockUpAria", { label })}
            onClick={() =>
              dispatch({ type: "move", id: block.id, direction: -1 })
            }
          >
            <ArrowUp strokeWidth={1.75} />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={index === total - 1}
            aria-label={t("moveBlockDownAria", { label })}
            onClick={() =>
              dispatch({ type: "move", id: block.id, direction: 1 })
            }
          >
            <ArrowDown strokeWidth={1.75} />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={t("removeBlockAria", { label })}
            onClick={() => dispatch({ type: "remove", id: block.id })}
          >
            <Trash2 strokeWidth={1.75} />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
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
      </CardContent>
    </Card>
  );
}

function BlockList({
  blocks,
  dispatch,
}: {
  blocks: readonly BlockInstance[];
  dispatch: Dispatch<StudioAction>;
}) {
  return (
    <AnimatePresence initial={false}>
      {blocks.map((block, index) => (
        <motion.div key={block.id} {...BLOCK_MOTION}>
          <BlockCard
            block={block}
            index={index}
            total={blocks.length}
            dispatch={dispatch}
          />
        </motion.div>
      ))}
    </AnimatePresence>
  );
}

function AddBlockSelect({
  leafOnly,
  disabled,
  placeholder,
  ariaLabel,
  onAdd,
}: {
  leafOnly: boolean;
  disabled?: boolean;
  placeholder: string;
  ariaLabel: string;
  onAdd: (block: BlockInstance) => void;
}) {
  const tBlocks = useTranslations("Blocks");
  const options = blockRegistry
    .list()
    .filter((definition) => !leafOnly || !definition.supportsChildren)
    .map((definition) => ({
      value: definition.type,
      label: blockTypeLabel(tBlocks, definition.type),
    }));

  return (
    <Select<string>
      items={options}
      value={null}
      disabled={disabled}
      onValueChange={(value) => {
        const block = value ? createDefaultBlock(blockRegistry, value) : null;
        if (block) onAdd(block);
      }}
    >
      <SelectTrigger className="w-full" aria-label={ariaLabel}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function ChildBlocks({
  block,
  dispatch,
}: {
  block: BlockInstance;
  dispatch: Dispatch<StudioAction>;
}) {
  const t = useTranslations("Studio");
  const children = block.children ?? [];

  return (
    <fieldset className="space-y-3 rounded-lg border border-dashed border-border p-3">
      <legend className="px-1 text-sm font-medium text-muted-foreground">
        {t("childBlocksLegend")}
      </legend>
      {children.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("childBlocksEmpty")}</p>
      ) : null}
      <BlockList blocks={children} dispatch={dispatch} />
      <AddBlockSelect
        leafOnly
        disabled={children.length >= BLOCK_NESTING.childrenMax}
        placeholder={t("addChildBlock")}
        ariaLabel={t("addChildBlockAria")}
        onAdd={(child) =>
          dispatch({ type: "add", block: child, parentId: block.id })
        }
      />
    </fieldset>
  );
}

export function BlockListEditor({
  blocks,
  dispatch,
}: {
  blocks: readonly BlockInstance[];
  dispatch: Dispatch<StudioAction>;
}) {
  const t = useTranslations("Studio");

  return (
    <div className="space-y-3">
      {blocks.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-3 py-4 text-sm text-muted-foreground">
          {t("blocksEmpty")}
        </p>
      ) : null}
      <BlockList blocks={blocks} dispatch={dispatch} />
      <AddBlockSelect
        leafOnly={false}
        placeholder={t("addBlock")}
        ariaLabel={t("addBlockAria")}
        onAdd={(block) => dispatch({ type: "add", block })}
      />
    </div>
  );
}
