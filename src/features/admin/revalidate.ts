import { revalidatePath } from "next/cache";
import { ROUTE_PATTERNS, ROUTES } from "@/config/constants";

export function revalidatePublicContent(): void {
  revalidatePath(ROUTES.home);
  revalidatePath(ROUTES.sitemap);
  revalidatePath(ROUTE_PATTERNS.folder, "page");
  revalidatePath(ROUTE_PATTERNS.note, "page");
  revalidatePath(ROUTES.admin);
}
