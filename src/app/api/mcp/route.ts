import { getPublicSupabaseClient } from "@/lib/supabase/public";
import { createInotesMcpHandler } from "@/mcp";

const handler = createInotesMcpHandler({
  getSupabaseClient: getPublicSupabaseClient,
});

export { handler as GET, handler as POST, handler as DELETE };
