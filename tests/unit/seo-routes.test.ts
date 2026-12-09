import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_APP_URL, ROUTES, getFolderPath, getNotePath } from "@/config/constants";
import type { FolderRecord } from "@/features/folders/types";
import type { NoteSummary } from "@/features/notes/types";
import { buildSitemapEntries } from "@/lib/sitemap-entries";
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

vi.mock("@/lib/supabase/public", () => ({
  getPublicSupabaseClient: vi.fn(async () => null),
}));

const ORIGIN = "https://notes.dhimxn.in";

function noteSummary(overrides: Partial<NoteSummary>): NoteSummary {
  return {
    id: "n1",
    ownerId: "o",
    folderId: null,
    slug: "how-rag-works",
    title: "RAG",
    topic: "AI",
    tags: [],
    status: "published",
    position: 0,
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-03T00:00:00Z",
    publishedAt: "2026-12-02T00:00:00Z",
    ...overrides,
  };
}

function folderRecord(overrides: Partial<FolderRecord>): FolderRecord {
  return {
    id: "f1",
    ownerId: "o",
    parentId: null,
    slug: "backend",
    title: "Backend",
    description: null,
    position: 0,
    status: "published",
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-04T00:00:00Z",
    ...overrides,
  };
}

describe("buildSitemapEntries", () => {
  it("lists home, published folders, and published notes with the latest lastModified", () => {
    const entries = buildSitemapEntries(
      ORIGIN,
      [noteSummary({})],
      [folderRecord({})]
    );
    const urls = entries.map((entry) => entry.url);

    expect(urls).toEqual([
      ORIGIN,
      `${ORIGIN}${getFolderPath("backend")}`,
      `${ORIGIN}${getNotePath("how-rag-works")}`,
    ]);
    expect(entries[0].lastModified).toBe("2026-12-04T00:00:00Z");
    expect(urls.some((url) => url.includes(ROUTES.admin))).toBe(false);
    expect(urls.some((url) => url.includes(ROUTES.login))).toBe(false);
    expect(urls.some((url) => url.includes(ROUTES.apiMcp))).toBe(false);
  });

  it("returns only the home entry when nothing is published", () => {
    expect(buildSitemapEntries(ORIGIN, [], [])).toEqual([
      { url: ORIGIN, changeFrequency: "weekly", priority: 1 },
    ]);
  });
});

describe("sitemap.ts", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("falls back to the home entry when Supabase is not configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", ORIGIN);

    const entries = await sitemap();
    expect(entries.map((entry) => entry.url)).toEqual([ORIGIN]);
  });
});

describe("proxy matcher", () => {
  it("excludes robots.txt and sitemap.xml from auth session proxy", () => {
    expect(proxyConfig.matcher[0]).toContain("robots.txt");
    expect(proxyConfig.matcher[0]).toContain("sitemap.xml");
    expect(proxyConfig.matcher[0]).toContain("api/mcp");
  });
});
