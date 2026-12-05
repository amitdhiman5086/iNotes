import { describe, expect, it } from "vitest";
import { getThemeStyleVars, INOTES_THEME } from "@/config/theme";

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
    expect(vars["--accent"]).toBe("#F5E6A3");
    expect(vars["--inotes-secondary-ink"]).toBe("#274C9B");
  });
});
