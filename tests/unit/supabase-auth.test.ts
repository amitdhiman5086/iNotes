import { afterEach, describe, expect, it, vi } from "vitest";
import {
  hasSupabaseEnv,
  resolveAuthRedirect,
  sanitizeNextPath,
  validateSupabaseEnv,
} from "@/lib/supabase/auth";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { createSupabaseServerClient } from "@/lib/supabase/server";

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    getAll: () => [],
    set: vi.fn(),
  })),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn((target: string) => {
    throw new Error(`NEXT_REDIRECT:${target}`);
  }),
}));

const ORIGINAL_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ORIGINAL_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

afterEach(() => {
  if (ORIGINAL_URL === undefined) {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  } else {
    process.env.NEXT_PUBLIC_SUPABASE_URL = ORIGINAL_URL;
  }
  if (ORIGINAL_KEY === undefined) {
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  } else {
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = ORIGINAL_KEY;
  }
});

describe("validateSupabaseEnv & hasSupabaseEnv", () => {
  it("returns trimmed credentials when valid", () => {
    const env = validateSupabaseEnv({
      url: " https://abc.supabase.co ",
      anonKey: " anon-key-123 ",
    });
    expect(env).toEqual({
      url: "https://abc.supabase.co",
      anonKey: "anon-key-123",
    });
    expect(
      hasSupabaseEnv({
        url: "https://abc.supabase.co",
        anonKey: "anon-key-123",
      })
    ).toBe(true);
  });

  it("throws on missing or invalid URL and blank anon key", () => {
    expect(() => validateSupabaseEnv({ url: "", anonKey: "k" })).toThrow(
      /NEXT_PUBLIC_SUPABASE_URL/
    );
    expect(() =>
      validateSupabaseEnv({ url: "not-a-url", anonKey: "k" })
    ).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
    expect(() =>
      validateSupabaseEnv({ url: "ftp://abc.supabase.co", anonKey: "k" })
    ).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
    expect(() =>
      validateSupabaseEnv({ url: "https://abc.supabase.co", anonKey: "   " })
    ).toThrow(/NEXT_PUBLIC_SUPABASE_ANON_KEY/);
    expect(
      hasSupabaseEnv({ url: "not-a-url", anonKey: "anon-key-123" })
    ).toBe(false);
  });
});

describe("sanitizeNextPath & resolveAuthRedirect", () => {
  it("rejects external, protocol-relative, backslash, dot-normalized, and /login loop paths", () => {
    expect(sanitizeNextPath(undefined)).toBe("/admin");
    expect(sanitizeNextPath("https://evil.com/admin")).toBe("/admin");
    expect(sanitizeNextPath("//evil.com/admin")).toBe("/admin");
    expect(sanitizeNextPath("/.//evil.com")).toBe("/admin");
    expect(sanitizeNextPath("/..//evil.com")).toBe("/admin");
    expect(sanitizeNextPath("/x/..//evil.com")).toBe("/admin");
    expect(sanitizeNextPath("/\\evil.com")).toBe("/admin");
    expect(sanitizeNextPath("/login")).toBe("/admin");
    expect(sanitizeNextPath("/LOGIN")).toBe("/admin");
    expect(sanitizeNextPath("/login?next=/admin")).toBe("/admin");
    expect(sanitizeNextPath("/admin/notes/123?tab=edit")).toBe(
      "/admin/notes/123?tab=edit"
    );
  });

  it("redirects unauthenticated /admin and .segments requests to /login and preserves deep subpaths", () => {
    expect(
      resolveAuthRedirect({ pathname: "/admin", isAuthenticated: false })
    ).toBe("/login");
    expect(
      resolveAuthRedirect({
        pathname: "/admin.segments/admin/__PAGE__.segment",
        isAuthenticated: false,
      })
    ).toBe("/login");
    expect(
      resolveAuthRedirect({
        pathname: "/admin/new",
        search: "?draft=1",
        isAuthenticated: false,
      })
    ).toBe("/login?next=%2Fadmin%2Fnew%3Fdraft%3D1");
    expect(
      resolveAuthRedirect({ pathname: "/admin", isAuthenticated: true })
    ).toBeNull();
  });

  it("redirects authenticated /login requests to /admin or sanitized next path", () => {
    expect(
      resolveAuthRedirect({ pathname: "/login", isAuthenticated: true })
    ).toBe("/admin");
    expect(
      resolveAuthRedirect({
        pathname: "/LOGIN",
        isAuthenticated: true,
        nextParam: "/admin/notes/abc",
      })
    ).toBe("/admin/notes/abc");
    expect(
      resolveAuthRedirect({
        pathname: "/login",
        isAuthenticated: true,
        nextParam: "/.//evil.com",
      })
    ).toBe("/admin");
    expect(
      resolveAuthRedirect({ pathname: "/login", isAuthenticated: false })
    ).toBeNull();
  });
});

describe("Supabase client factories", () => {
  it("throw on missing env in browser and server factories", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    expect(() => createSupabaseBrowserClient()).toThrow(
      /NEXT_PUBLIC_SUPABASE_URL/
    );
    await expect(createSupabaseServerClient()).rejects.toThrow(
      /NEXT_PUBLIC_SUPABASE_URL/
    );
  });
});
