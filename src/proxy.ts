import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasSupabaseEnv, resolveAuthRedirect } from "@/lib/supabase/auth";

export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const pathname = request.nextUrl.pathname;
  const search = request.nextUrl.search;
  const nextParam = request.nextUrl.searchParams.get("next");

  if (!hasSupabaseEnv({ url, anonKey })) {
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

  const supabase = createServerClient(url!, anonKey!, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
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
    return redirectResponse;
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api/health|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
