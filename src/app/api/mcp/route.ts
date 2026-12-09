import { revalidatePublicContent } from "@/features/admin/revalidate";
import { getPublicSupabaseClient } from "@/lib/supabase/public";
import { getMcpOwnerContext } from "@/lib/supabase/service";
import { createInotesMcpHandler } from "@/mcp";

const handler = createInotesMcpHandler({
  getSupabaseClient: getPublicSupabaseClient,
  getOwnerContext: getMcpOwnerContext,
  revalidate: revalidatePublicContent,
});

export { handler as GET, handler as POST, handler as DELETE };
