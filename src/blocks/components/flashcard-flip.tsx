"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Toggle } from "@/components/ui/toggle";
import { getMotionStyle } from "@/config/theme";
import { useRecall } from "@/features/notes/components/recall";

function Face({
  label,
  visible,
  back,
  className,
  children,
}: {
  label: string;
  visible: boolean;
  back?: boolean;
  className: string;
  children: ReactNode;
}) {
  return (
    <div
      aria-hidden={!visible || undefined}
      inert={!visible}
      style={getMotionStyle("sheet", "inOut")}
      className={`col-start-1 row-start-1 space-y-2 rounded-xl border border-border p-5 text-base leading-relaxed transition-opacity [backface-visibility:hidden] motion-reduce:[backface-visibility:visible] ${
        back
          ? "[transform:rotateY(180deg)] motion-reduce:[transform:none]"
          : ""
      } ${visible ? "" : "motion-reduce:opacity-0"} ${className}`}
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <div>{children}</div>
    </div>
  );
}

export function FlashcardFlip({
  front,
  back,
}: {
  front: ReactNode;
  back: ReactNode;
}) {
  const t = useTranslations("Blocks");
  const { enabled, generation, announceReveal } = useRecall();
  const [flip, setFlip] = useState({ revealed: false, generation });
  const revealed = flip.revealed && flip.generation === generation;

  function setRevealed(next: boolean) {
    setFlip({ revealed: next, generation });
    if (next && enabled) announceReveal();
  }

  return (
    <div className="space-y-3">
      <div className="[perspective:1200px]">
        <div
          style={getMotionStyle("sheet", "inOut")}
          className={`grid transition-transform [transform-style:preserve-3d] motion-reduce:transition-none motion-reduce:[transform:none] ${
            revealed ? "[transform:rotateY(180deg)]" : ""
          }`}
        >
          <Face
            label={t("flashcardFrontLabel")}
            visible={!revealed}
            className="bg-card"
          >
            {front}
          </Face>
          <Face
            label={t("flashcardBackLabel")}
            visible={revealed}
            back
            className="bg-secondary"
          >
            {back}
          </Face>
        </div>
      </div>
      <Toggle
        variant="outline"
        pressed={revealed}
        onPressedChange={setRevealed}
      >
        {t("flashcardReveal")}
      </Toggle>
    </div>
  );
}
