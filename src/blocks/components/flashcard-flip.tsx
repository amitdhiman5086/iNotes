"use client";

import { useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { Toggle } from "@/components/ui/toggle";
import { INOTES_THEME } from "@/config/theme";

const { fastMs, normalMs, ease } = INOTES_THEME.motion;

function Face({
  label,
  visible,
  flipped,
  reduceMotion,
  className,
  children,
}: {
  label: string;
  visible: boolean;
  flipped?: boolean;
  reduceMotion: boolean;
  className: string;
  children: ReactNode;
}) {
  return (
    <motion.div
      aria-hidden={!visible}
      inert={!visible}
      initial={false}
      animate={reduceMotion ? { opacity: visible ? 1 : 0 } : undefined}
      transition={{ duration: fastMs / 1000, ease }}
      style={flipped && !reduceMotion ? { rotateY: 180 } : undefined}
      className={`col-start-1 row-start-1 space-y-2 rounded-xl border border-border p-5 text-base leading-relaxed ${
        reduceMotion ? "" : "[backface-visibility:hidden]"
      } ${className}`}
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <div>{children}</div>
    </motion.div>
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
  const [revealed, setRevealed] = useState(false);
  const reduceMotion = Boolean(useReducedMotion());

  return (
    <div className="space-y-3">
      <div className="[perspective:1200px]">
        <motion.div
          className="grid [transform-style:preserve-3d]"
          initial={false}
          animate={reduceMotion ? undefined : { rotateY: revealed ? 180 : 0 }}
          transition={{ duration: normalMs / 1000, ease }}
        >
          <Face
            label={t("flashcardFrontLabel")}
            visible={!revealed}
            reduceMotion={reduceMotion}
            className="bg-card"
          >
            {front}
          </Face>
          <Face
            label={t("flashcardBackLabel")}
            visible={revealed}
            flipped
            reduceMotion={reduceMotion}
            className="bg-secondary"
          >
            {back}
          </Face>
        </motion.div>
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
