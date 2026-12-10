import { describe, expect, it } from "vitest";
import {
  getMotionStyle,
  getMotionTransition,
  getThemeStyleVars,
  INOTES_THEME,
} from "@/config/theme";

describe("INOTES_THEME", () => {
  it("locks Field Notebook palette tokens", () => {
    expect(INOTES_THEME.world).toBe("Field Notebook");
    expect(INOTES_THEME.colors.background).toBe("#F7F5EF");
    expect(INOTES_THEME.colors.card).toBe("#FFFDF8");
    expect(INOTES_THEME.colors.foreground).toBe("#1A2744");
    expect(INOTES_THEME.colors.primary).toBe("#C84B31");
    expect(INOTES_THEME.colors.accent).toBe("#F5E6A3");
  });

  it("exposes CSS custom properties for shadcn/ui and domain surfaces", () => {
    const vars = getThemeStyleVars() as Record<string, string>;

    expect(vars["--background"]).toBe("#F7F5EF");
    expect(vars["--card"]).toBe("#FFFDF8");
    expect(vars["--foreground"]).toBe("#1A2744");
    expect(vars["--primary"]).toBe("#C84B31");
    expect(vars["--primary-hover"]).toBe("#A63D26");
    expect(vars["--accent"]).toBe("#F5E6A3");
    expect(vars["--inotes-secondary-ink"]).toBe("#274C9B");
  });

  it("points getMotionStyle at the motion tokens", () => {
    expect(getMotionStyle("press")).toEqual({
      transitionDuration: "var(--dur-press)",
      transitionTimingFunction: "var(--ease-out)",
    });
    expect(getMotionStyle("sheet", "drawer")).toEqual({
      transitionDuration: "var(--dur-sheet)",
      transitionTimingFunction: "var(--ease-drawer)",
    });
  });

  it("mirrors the motion tokens as CSS custom properties", () => {
    const vars = getThemeStyleVars() as Record<string, string>;

    expect(vars["--ease-out"]).toBe("cubic-bezier(0.23, 1, 0.32, 1)");
    expect(vars["--ease-in-out"]).toBe("cubic-bezier(0.77, 0, 0.175, 1)");
    expect(vars["--ease-drawer"]).toBe("cubic-bezier(0.32, 0.72, 0, 1)");
    expect(vars["--dur-press"]).toBe("120ms");
    expect(vars["--dur-sheet"]).toBe("320ms");
  });

  it("converts duration tokens to seconds for the motion library", () => {
    expect(getMotionTransition("base", "inOut")).toEqual({
      duration: 0.22,
      ease: [0.77, 0, 0.175, 1],
    });
  });
});
