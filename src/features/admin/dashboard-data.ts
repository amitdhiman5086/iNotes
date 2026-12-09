import type { SupabaseClient } from "@supabase/supabase-js";
import { listOwnerFolders } from "@/features/folders/queries";
import type { FolderRecord } from "@/features/folders/types";
import { settle } from "@/features/notes/public-data";
import { listOwnerNotes } from "@/features/notes/queries";
import type { NoteSummary } from "@/features/notes/types";

export interface AdminDashboardData {
  notes: NoteSummary[] | null;
  folders: FolderRecord[] | null;
}

export async function loadAdminDashboard(
  client: SupabaseClient,
  ownerId: string
): Promise<AdminDashboardData> {
  const [notes, folders] = await Promise.all([
    settle(() => listOwnerNotes(client, ownerId), null),
    settle(() => listOwnerFolders(client, ownerId), null),
  ]);
  return { notes, folders };
}
