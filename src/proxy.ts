import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  resolveAuthRedirect,
  validateSupabaseEnv,
  type SupabaseEnv,
} from "@/lib/supabase/auth";

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const search = request.nextUrl.search;
  const nextParam = request.nextUrl.searchParams.get("next");

  let env: SupabaseEnv | null = null;
  try {
    env = validateSupabaseEnv({
      url: process.env.NEXT_PUBLIC_SUPABASE_URL,
      anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    });
  } catch {
    env = null;
  }

  if (!env) {
    const fallbackTarget = resolveAuthRedirect({
      pathname,
      search,
      isAuthenticated: false,
      nextParam,
    });
    if (fallbackTarget) {
      return NextResponse.redirect(new URL(fallbackTarget, request.url));
    }
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });
  const responseHeaders = new Headers();

  const supabase = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
        Object.entries(headers).forEach(([key, value]) => {
          responseHeaders.set(key, value);
          supabaseResponse.headers.set(key, value);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const redirectTarget = resolveAuthRedirect({
    pathname,
    search,
    isAuthenticated: Boolean(user),
    nextParam,
  });

  if (redirectTarget) {
    const redirectResponse = NextResponse.redirect(
      new URL(redirectTarget, request.url)
    );
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    responseHeaders.forEach((value, key) => {
      redirectResponse.headers.set(key, value);
    });
    return redirectResponse;
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|api/health|api/mcp|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
