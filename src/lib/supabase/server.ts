import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { ROUTES } from "@/config/constants";
import { hasSupabaseEnv, validateSupabaseEnv } from "./auth";

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  // `partialPrefetching` lets `cookies()` resolve during runtime prerenders,
  // and Supabase auth reads `Date.now()` for session expiry. `io()` keeps the
  // auth client out of every prerender so it only runs at request time.
  await io();
  const { url, anonKey } = validateSupabaseEnv({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Components cannot mutate cookies; src/proxy.ts handles refresh.
        }
      },
    },
  });
}

export async function requireOwnerUser() {
  if (
    !hasSupabaseEnv({
      url: process.env.NEXT_PUBLIC_SUPABASE_URL,
      anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    })
  ) {
    await cookies();
    redirect(ROUTES.login);
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect(ROUTES.login);
  }

  return user;
}

export async function getOwnerSession(): Promise<{
  supabase: SupabaseClient;
  user: User;
} | null> {
  if (
    !hasSupabaseEnv({
      url: process.env.NEXT_PUBLIC_SUPABASE_URL,
      anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    })
  ) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  return error || !user ? null : { supabase, user };
}
