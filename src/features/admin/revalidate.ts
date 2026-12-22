import { revalidatePath, revalidateTag } from "next/cache";
import {
  PUBLIC_CACHE_TAGS,
  ROUTE_PATTERNS,
  ROUTES,
} from "@/config/constants";

export function revalidatePublicContent(): void {
  // `updateTag` is Server Action only, and MCP writes run in a route handler.
  for (const tag of Object.values(PUBLIC_CACHE_TAGS)) {
    revalidateTag(tag, { expire: 0 });
  }
  revalidatePath(ROUTES.home);
  revalidatePath(ROUTES.sitemap);
  revalidatePath(ROUTE_PATTERNS.folder, "page");
  revalidatePath(ROUTE_PATTERNS.note, "page");
  revalidatePath(ROUTES.admin);
}
