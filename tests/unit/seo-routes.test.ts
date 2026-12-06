import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_APP_URL, ROUTES, getNotePath } from "@/config/constants";
import { SAMPLE_NOTES, getPublishedSampleNotes } from "@/data/sample-notes";
import { resolveAppOrigin } from "@/lib/site-url";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { config as proxyConfig } from "@/proxy";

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

describe("sitemap.ts", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("outputs home and published note URLs only while excluding drafts and private routes", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://notes.dhimxn.in");

    const entries = sitemap();
    const urls = entries.map((entry) => entry.url);
    const published = getPublishedSampleNotes();
    const drafts = SAMPLE_NOTES.filter((note) => note.status !== "published");

    expect(urls).toContain("https://notes.dhimxn.in");
    for (const note of published) {
      expect(urls).toContain(`https://notes.dhimxn.in${getNotePath(note.slug)}`);
    }
    for (const draft of drafts) {
      expect(urls).not.toContain(
        `https://notes.dhimxn.in${getNotePath(draft.slug)}`
      );
    }
    expect(urls.some((url) => url.includes(ROUTES.admin))).toBe(false);
    expect(urls.some((url) => url.includes(ROUTES.login))).toBe(false);
    expect(urls.some((url) => url.includes(ROUTES.apiMcp))).toBe(false);
  });
});

describe("proxy matcher", () => {
  it("excludes robots.txt and sitemap.xml from auth session proxy", () => {
    expect(proxyConfig.matcher[0]).toContain("robots.txt");
    expect(proxyConfig.matcher[0]).toContain("sitemap.xml");
  });
});
