import { createBrowserClient } from "@supabase/ssr";
import { validateSupabaseEnv } from "./auth";

export function createSupabaseBrowserClient() {
  const { url, anonKey } = validateSupabaseEnv({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });

  return createBrowserClient(url, anonKey);
}
