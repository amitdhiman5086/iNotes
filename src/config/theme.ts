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
    fastMs: 140,
    normalMs: 240,
    ease: [0.16, 1, 0.3, 1] as const,
  },
} as const;

export function getMotionStyle(ms: number): CSSProperties {
  const [x1, y1, x2, y2] = INOTES_THEME.motion.ease;
  return {
    transitionDuration: `${ms}ms`,
    transitionTimingFunction: `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})`,
  };
}

export function getThemeStyleVars(): CSSProperties {
  const { colors, domain } = INOTES_THEME;
  return {
    "--background": colors.background,
    "--foreground": colors.foreground,
    "--card": colors.card,
    "--card-foreground": colors.cardForeground,
    "--popover": colors.popover,
    "--popover-foreground": colors.popoverForeground,
    "--primary": colors.primary,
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
  } as CSSProperties;
}
