import { useQueryClient } from "@tanstack/react-query";
import { noteKeys } from "@/config/query-keys";

/** Marks every cached note list and detail stale after a note write. */
export function useInvalidateNotes(): () => Promise<void> {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: noteKeys.all });
}
