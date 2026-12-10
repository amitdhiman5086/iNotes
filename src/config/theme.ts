import type { CSSProperties } from "react";

export type SurfaceTexture = "grid" | "dot" | "ruled" | "plain";
export type DiagramStyle = "sketch" | "technical";

/**
 * Single editable source of truth for iNotes colors, typography, surface texture, and motion.
 * Synced directly with shadcn/ui semantic CSS variables in `src/app/globals.css`.
 */
export const INOTES_THEME = {
  world: "Field Notebook",
  texture: "grid" as SurfaceTexture,
  diagramStyle: "sketch" as DiagramStyle,
  colors: {
    background: "#F7F5EF",
    foreground: "#1A2744",
    card: "#FFFDF8",
    cardForeground: "#1A2744",
    popover: "#FFFDF8",
    popoverForeground: "#1A2744",
    primary: "#C84B31",
    primaryHover: "#A63D26",
    primaryForeground: "#FFFFFF",
    secondary: "#F0ECE1",
    secondaryForeground: "#1A2744",
    muted: "#F0ECE1",
    mutedForeground: "#46536E",
    accent: "#F5E6A3",
    accentForeground: "#1A2744",
    destructive: "#B91C1C",
    destructiveForeground: "#FFFFFF",
    border: "#D8D2C3",
    input: "#D8D2C3",
    ring: "#C84B31",
  },
  domain: {
    secondaryInk: "#274C9B",
    factBg: "#EEF2FA",
    factBorder: "#B9C8E8",
    exampleBg: "#FDF8E6",
    exampleBorder: "#E5D28D",
    gridLine: "rgba(26, 39, 68, 0.065)",
  },
  fonts: {
    hand: "Caveat",
    body: "Atkinson Hyperlegible",
    mono: "JetBrains Mono",
  },
  motion: {
    ease: {
      out: [0.23, 1, 0.32, 1],
      inOut: [0.77, 0, 0.175, 1],
      drawer: [0.32, 0.72, 0, 1],
    },
    durationMs: {
      press: 120,
      fast: 160,
      base: 220,
      sheet: 320,
    },
  },
} as const;

export const SERIES_TONE_CLASSES = [
  "bg-primary",
  "bg-inotes-secondary-ink",
  "bg-foreground",
  "bg-accent",
] as const;

export function getSeriesToneClass(tone: number): string {
  return SERIES_TONE_CLASSES[tone % SERIES_TONE_CLASSES.length];
}

export type MotionEase = keyof typeof INOTES_THEME.motion.ease;
export type MotionDuration = keyof typeof INOTES_THEME.motion.durationMs;

const MOTION_CSS_NAMES = {
  easeOut: "--ease-out",
  easeInOut: "--ease-in-out",
  easeDrawer: "--ease-drawer",
  press: "--dur-press",
  fast: "--dur-fast",
  base: "--dur-base",
  sheet: "--dur-sheet",
} as const;

const EASE_VAR: Record<MotionEase, string> = {
  out: MOTION_CSS_NAMES.easeOut,
  inOut: MOTION_CSS_NAMES.easeInOut,
  drawer: MOTION_CSS_NAMES.easeDrawer,
};

export function getMotionStyle(
  duration: MotionDuration,
  ease: MotionEase = "out"
): CSSProperties {
  return {
    transitionDuration: `var(${MOTION_CSS_NAMES[duration]})`,
    transitionTimingFunction: `var(${EASE_VAR[ease]})`,
  };
}

export function getMotionTransition(
  duration: MotionDuration,
  ease: MotionEase = "out"
) {
  return {
    duration: INOTES_THEME.motion.durationMs[duration] / 1000,
    ease: INOTES_THEME.motion.ease[ease],
  };
}

function cubicBezier([x1, y1, x2, y2]: readonly number[]): string {
  return `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})`;
}

export function getThemeStyleVars(): CSSProperties {
  const { colors, domain, motion } = INOTES_THEME;
  return {
    "--background": colors.background,
    "--foreground": colors.foreground,
    "--card": colors.card,
    "--card-foreground": colors.cardForeground,
    "--popover": colors.popover,
    "--popover-foreground": colors.popoverForeground,
    "--primary": colors.primary,
    "--primary-hover": colors.primaryHover,
    "--primary-foreground": colors.primaryForeground,
    "--secondary": colors.secondary,
    "--secondary-foreground": colors.secondaryForeground,
    "--muted": colors.muted,
    "--muted-foreground": colors.mutedForeground,
    "--accent": colors.accent,
    "--accent-foreground": colors.accentForeground,
    "--destructive": colors.destructive,
    "--destructive-foreground": colors.destructiveForeground,
    "--border": colors.border,
    "--input": colors.input,
    "--ring": colors.ring,
    "--inotes-secondary-ink": domain.secondaryInk,
    "--inotes-fact-bg": domain.factBg,
    "--inotes-fact-border": domain.factBorder,
    "--inotes-example-bg": domain.exampleBg,
    "--inotes-example-border": domain.exampleBorder,
    "--inotes-grid-line": domain.gridLine,
    [MOTION_CSS_NAMES.easeOut]: cubicBezier(motion.ease.out),
    [MOTION_CSS_NAMES.easeInOut]: cubicBezier(motion.ease.inOut),
    [MOTION_CSS_NAMES.easeDrawer]: cubicBezier(motion.ease.drawer),
    [MOTION_CSS_NAMES.press]: `${motion.durationMs.press}ms`,
    [MOTION_CSS_NAMES.fast]: `${motion.durationMs.fast}ms`,
    [MOTION_CSS_NAMES.base]: `${motion.durationMs.base}ms`,
    [MOTION_CSS_NAMES.sheet]: `${motion.durationMs.sheet}ms`,
  } as CSSProperties;
}
