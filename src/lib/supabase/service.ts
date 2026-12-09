import { createClient } from "@supabase/supabase-js";
import { isUuid } from "@/features/folders/validation";
import type { McpOwnerContext } from "@/mcp/types";

export async function getMcpOwnerContext(): Promise<McpOwnerContext | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const ownerId = process.env.MCP_OWNER_ID;
  if (!url || !serviceKey || !isUuid(ownerId)) return null;

  const client = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return { client, ownerId };
}
