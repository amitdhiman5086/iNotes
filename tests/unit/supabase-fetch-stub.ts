import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { vi } from "vitest";

export interface StubResponse {
  status?: number;
  body: unknown;
}

export function createStubClient(responses: StubResponse[]): {
  client: SupabaseClient;
  requests: URL[];
} {
  const requests: URL[] = [];
  const queue = [...responses];
  const stubFetch = vi.fn<typeof fetch>(async (input) => {
    requests.push(new URL(String(input)));
    const next = queue.shift() ?? { status: 500, body: { message: "no stub" } };
    return new Response(JSON.stringify(next.body), {
      status: next.status ?? 200,
      headers: { "content-type": "application/json" },
    });
  });

  const client = createClient("http://supabase.test", "anon-test-key", {
    global: { fetch: stubFetch },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return { client, requests };
}
