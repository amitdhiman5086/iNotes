export type SupabaseEnv = {
  url: string;
  anonKey: string;
};

export function validateSupabaseEnv(env: {
  url?: string;
  anonKey?: string;
}): SupabaseEnv {
  const url = env.url?.trim() ?? "";
  const anonKey = env.anonKey?.trim() ?? "";

  if (!url) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL");
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("Invalid NEXT_PUBLIC_SUPABASE_URL");
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Invalid NEXT_PUBLIC_SUPABASE_URL");
  }

  if (!anonKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }

  return { url, anonKey };
}

export function hasSupabaseEnv(env: {
  url?: string;
  anonKey?: string;
}): boolean {
  try {
    validateSupabaseEnv(env);
    return true;
  } catch {
    return false;
  }
}

export function sanitizeNextPath(nextPath?: string | null): string {
  const trimmed = nextPath?.trim() ?? "";
  if (
    !trimmed ||
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\")
  ) {
    return "/admin";
  }

  try {
    const parsed = new URL(trimmed, "http://localhost");
    if (
      parsed.origin !== "http://localhost" ||
      parsed.pathname === "/login" ||
      parsed.pathname.startsWith("/login/")
    ) {
      return "/admin";
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return "/admin";
  }
}

export function resolveAuthRedirect(input: {
  pathname: string;
  search?: string;
  isAuthenticated: boolean;
  nextParam?: string | null;
}): string | null {
  const { pathname, search = "", isAuthenticated, nextParam } = input;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (isAuthenticated) {
      return null;
    }
    if (pathname === "/admin" && !search) {
      return "/login";
    }
    return `/login?next=${encodeURIComponent(`${pathname}${search}`)}`;
  }

  if (pathname === "/login" && isAuthenticated) {
    return sanitizeNextPath(nextParam);
  }

  return null;
}
