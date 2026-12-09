import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { vi } from "vitest";

export interface StubResponse {
  status?: number;
  body: unknown;
}

export interface StubCall {
  url: URL;
  method: string;
  body: unknown;
  prefer: string | null;
}

export function createStubClient(responses: StubResponse[]): {
  client: SupabaseClient;
  requests: URL[];
  calls: StubCall[];
} {
  const requests: URL[] = [];
  const calls: StubCall[] = [];
  const queue = [...responses];
  const stubFetch = vi.fn<typeof fetch>(async (input, init) => {
    const url = new URL(String(input));
    requests.push(url);
    calls.push({
      url,
      method: init?.method ?? "GET",
      body: typeof init?.body === "string" ? JSON.parse(init.body) : null,
      prefer: new Headers(init?.headers).get("prefer"),
    });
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

  return { client, requests, calls };
}
