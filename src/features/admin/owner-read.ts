import type { SupabaseClient } from "@supabase/supabase-js";
import { getOwnerSession } from "@/lib/supabase/server";

const PRIVATE_HEADERS = { "Cache-Control": "private, no-store" };

export async function ownerReadResponse<T>(
  read: (client: SupabaseClient, ownerId: string) => Promise<T>
): Promise<Response> {
  const session = await getOwnerSession();
  if (!session) {
    return Response.json(
      { error: "unauthorized" },
      { status: 401, headers: PRIVATE_HEADERS }
    );
  }
  try {
    const data = await read(session.supabase, session.user.id);
    return Response.json(data, { headers: PRIVATE_HEADERS });
  } catch {
    return Response.json(
      { error: "failed" },
      { status: 500, headers: PRIVATE_HEADERS }
    );
  }
}
