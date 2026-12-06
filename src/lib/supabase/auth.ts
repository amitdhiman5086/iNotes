import { ROUTES } from "@/config/constants";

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
    return ROUTES.admin;
  }

  try {
    const parsed = new URL(trimmed, "http://localhost");
    const lowerPath = parsed.pathname.toLowerCase();
    if (
      parsed.origin !== "http://localhost" ||
      !parsed.pathname.startsWith("/") ||
      parsed.pathname.startsWith("//") ||
      lowerPath === ROUTES.login ||
      lowerPath.startsWith(`${ROUTES.login}/`)
    ) {
      return ROUTES.admin;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return ROUTES.admin;
  }
}

export function resolveAuthRedirect(input: {
  pathname: string;
  search?: string;
  isAuthenticated: boolean;
  nextParam?: string | null;
}): string | null {
  const { pathname, search = "", isAuthenticated, nextParam } = input;
  const lowerPath = pathname.toLowerCase();

  if (
    lowerPath === ROUTES.admin ||
    lowerPath.startsWith(`${ROUTES.admin}/`) ||
    lowerPath.startsWith(`${ROUTES.admin}.`)
  ) {
    if (isAuthenticated) {
      return null;
    }
    if (
      (lowerPath === ROUTES.admin && !search) ||
      lowerPath.startsWith(`${ROUTES.admin}.`)
    ) {
      return ROUTES.login;
    }
    return `${ROUTES.login}?next=${encodeURIComponent(`${pathname}${search}`)}`;
  }

  if (lowerPath === ROUTES.login && isAuthenticated) {
    return sanitizeNextPath(nextParam);
  }

  return null;
}
