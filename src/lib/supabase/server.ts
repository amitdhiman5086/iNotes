import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { validateSupabaseEnv } from "./auth";

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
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
