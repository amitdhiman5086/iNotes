import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_APP_URL, ROUTES } from "@/config/constants";
import { resolveAppOrigin } from "@/lib/site-url";
import robots from "@/app/robots";

describe("resolveAppOrigin", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("prefers NEXT_PUBLIC_APP_URL and normalizes to origin", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://notes.dhimxn.in/path");
    vi.stubEnv("VERCEL_URL", "preview.vercel.app");

    expect(resolveAppOrigin()).toBe("https://notes.dhimxn.in");
  });

  it("falls back to VERCEL_URL with https scheme when NEXT_PUBLIC_APP_URL is blank", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "  ");
    vi.stubEnv("VERCEL_URL", "i-notes-preview.vercel.app");

    expect(resolveAppOrigin()).toBe("https://i-notes-preview.vercel.app");
  });

  it("falls back to DEFAULT_APP_URL when no valid URL env is set", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    vi.stubEnv("VERCEL_URL", "");

    expect(resolveAppOrigin()).toBe(DEFAULT_APP_URL);
  });
});

describe("robots.ts", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("disallows admin, login, and MCP endpoints and points to canonical sitemap", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://notes.dhimxn.in");

    const result = robots();
    expect(result.rules).toEqual([
      {
        userAgent: "*",
        allow: ROUTES.home,
        disallow: [ROUTES.admin, ROUTES.login, ROUTES.apiMcp],
      },
    ]);
    expect(result.sitemap).toBe(`https://notes.dhimxn.in${ROUTES.sitemap}`);
  });
});
