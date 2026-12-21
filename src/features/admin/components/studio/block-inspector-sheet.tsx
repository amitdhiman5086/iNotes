"use client";

import { useState, type Dispatch } from "react";
import { Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { blockRegistry, type BlockInstance } from "@/blocks";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  ChildBlocks,
  blockTypeLabel,
} from "@/features/admin/components/studio/child-block-editor";
import type { StudioAction } from "@/features/admin/studio/reducer";

export function BlockInspectorBody({
  block,
  onDelete,
  dispatch,
}: {
  block: BlockInstance;
  onDelete: (id: string) => void;
  dispatch: Dispatch<StudioAction>;
}) {
  const t = useTranslations("Studio");
  const definition = blockRegistry.get(block.type);
  const Editor = definition?.editor;

  return (
    <>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        {Editor ? (
          <Editor
            block={block}
            onChange={(next) => dispatch({ type: "update", block: next })}
          />
        ) : (
          <p className="text-sm text-muted-foreground">
            {t("inspectorNoProps")}
          </p>
        )}
        {definition?.supportsChildren ? (
          <ChildBlocks block={block} dispatch={dispatch} />
        ) : null}
      </div>
      <SheetFooter className="border-t border-border p-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onDelete(block.id)}
          className="justify-center text-destructive hover:bg-destructive/10 hover:text-destructive max-md:min-h-11"
        >
          <Trash2 className="size-4" strokeWidth={1.75} />
          {t("inspectorDeleteBlock")}
        </Button>
      </SheetFooter>
    </>
  );
}

export function BlockInspectorSheet({
  block,
  onClose,
  onDelete,
  dispatch,
}: {
  block: BlockInstance | null;
  onClose: () => void;
  onDelete?: (id: string) => void;
  dispatch: Dispatch<StudioAction>;
}) {
  const t = useTranslations("Studio");
  const tBlocks = useTranslations("Blocks");
  const [lastBlock, setLastBlock] = useState<BlockInstance | null>(block);
  if (block && block !== lastBlock) {
    setLastBlock(block);
  }
  const activeBlock = block ?? lastBlock;
  const label = activeBlock ? blockTypeLabel(tBlocks, activeBlock.type) : "";

  return (
    <Sheet
      open={block !== null}
      modal={false}
      disablePointerDismissal
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      onOpenChangeComplete={(open) => {
        if (!open) setLastBlock(null);
      }}
    >
      <SheetContent
        side="right"
        showOverlay={false}
        showCloseButton={false}
        className="w-full gap-0 border-border p-0 sm:max-w-sm max-lg:inset-x-0! max-lg:bottom-0! max-lg:top-auto! max-lg:left-0! max-lg:right-0! max-lg:h-auto! max-lg:max-h-[62dvh]! max-lg:w-full! max-lg:max-w-none! max-lg:rounded-t-xl max-lg:border-l-0 max-lg:border-t max-lg:pb-[env(safe-area-inset-bottom)] max-lg:shadow-2xl max-lg:data-starting-style:translate-x-0! max-lg:data-starting-style:translate-y-10! max-lg:data-ending-style:translate-x-0! max-lg:data-ending-style:translate-y-10! lg:top-14! lg:h-[calc(100dvh-3.5rem)]! lg:w-[380px] lg:max-w-[380px]"
      >
        {activeBlock ? (
          <>
            <SheetHeader className="relative border-b border-border pr-12">
              <SheetTitle className="font-hand text-2xl font-bold leading-none">
                {t("inspectorTitle", { label })}
              </SheetTitle>
              <SheetClose
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t("inspectorCloseAria")}
                    className="absolute right-2 top-2 max-md:size-11"
                  />
                }
              >
                <X strokeWidth={1.75} />
              </SheetClose>
            </SheetHeader>
            <BlockInspectorBody
              block={activeBlock}
              onDelete={(id) => {
                if (onDelete) {
                  onDelete(id);
                } else {
                  dispatch({ type: "remove", id });
                  onClose();
                }
              }}
              dispatch={dispatch}
            />
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
