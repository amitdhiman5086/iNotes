"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { DiagramZoom } from "@/features/notes/components/diagram-zoom";

export function DiagramExpand({
  label,
  trigger,
  expanded,
}: {
  label: string;
  trigger: ReactNode;
  expanded: ReactNode;
}) {
  const t = useTranslations("Diagram");

  return (
    <Sheet>
      <SheetTrigger
        aria-label={t("expand", { title: label })}
        className="block w-full rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:hidden"
      >
        {trigger}
      </SheetTrigger>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="h-dvh data-[side=bottom]:h-dvh gap-0 rounded-none bg-secondary"
      >
        <SheetHeader className="flex-row items-start justify-between gap-2 border-b border-border">
          <div className="min-w-0">
            <SheetTitle className="font-hand text-xl font-bold">
              {label}
            </SheetTitle>
            <SheetDescription>{t("zoomHint")}</SheetDescription>
          </div>
          <SheetClose
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t("close")}
              />
            }
          >
            <X strokeWidth={1.75} />
          </SheetClose>
        </SheetHeader>
        <DiagramZoom>{expanded}</DiagramZoom>
      </SheetContent>
    </Sheet>
  );
}
