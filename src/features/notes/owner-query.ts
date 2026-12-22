import { queryOptions } from "@tanstack/react-query";
import { ROUTES } from "@/config/constants";
import { noteKeys } from "@/config/query-keys";
import type { NoteSummary } from "@/features/notes/types";
import { fetchJson } from "@/lib/fetch-json";

export function ownerNotesQuery(ownerId: string) {
  return queryOptions({
    queryKey: noteKeys.owner.list(ownerId),
    queryFn: ({ signal }) =>
      fetchJson<NoteSummary[]>(ROUTES.apiAdminNotes, signal),
  });
}
