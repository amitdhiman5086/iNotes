import { environmentManager, QueryClient } from "@tanstack/react-query";
import { QUERY_STALE_TIME_MS } from "@/config/constants";

let browserQueryClient: QueryClient | undefined;

function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { staleTime: QUERY_STALE_TIME_MS } },
  });
}

/** Isolates each server render; reuses one client in the browser. */
export function getQueryClient(): QueryClient {
  if (environmentManager.isServer()) return createQueryClient();
  browserQueryClient ??= createQueryClient();
  return browserQueryClient;
}
