import { connection } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { hasSupabaseEnv, validateSupabaseEnv } from "./auth";
import { publicFetch } from "./public-fetch";

export async function getPublicSupabaseClient(): Promise<SupabaseClient | null> {
  await connection();
  const env = {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  };
  if (!hasSupabaseEnv(env)) return null;
  const { url, anonKey } = validateSupabaseEnv(env);
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: publicFetch },
  });
}
