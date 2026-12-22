import { useQueryClient } from "@tanstack/react-query";
import { folderKeys } from "@/config/query-keys";

/** Marks every cached folder list and detail stale after a folder write. */
export function useInvalidateFolders(): () => Promise<void> {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: folderKeys.all });
}
