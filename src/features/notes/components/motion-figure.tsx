"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { INOTES_THEME } from "@/config/theme";

export function MotionFigure({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.figure
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: INOTES_THEME.motion.ease }}
      className={className}
    >
      {children}
    </motion.figure>
  );
}
