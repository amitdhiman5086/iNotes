import { queryOptions } from "@tanstack/react-query";
import { ROUTES } from "@/config/constants";
import { folderKeys } from "@/config/query-keys";
import type { FolderRecord } from "@/features/folders/types";
import { fetchJson } from "@/lib/fetch-json";

export function ownerFoldersQuery(ownerId: string) {
  return queryOptions({
    queryKey: folderKeys.owner.list(ownerId),
    queryFn: ({ signal }) =>
      fetchJson<FolderRecord[]>(ROUTES.apiAdminFolders, signal),
  });
}
