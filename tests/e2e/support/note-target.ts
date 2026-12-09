import type { APIRequestContext } from "@playwright/test";
import { ROUTES } from "@/config/constants";
import { getE2EEnv } from "./env";

export const NO_NOTE_SKIP_REASON =
  "No published note: set E2E_NOTE_SLUG or publish a note";

export async function resolveNotePath(
  request: APIRequestContext,
): Promise<string | undefined> {
  const prefix = `${ROUTES.notes}/`;
  const { noteSlug } = getE2EEnv();
  if (noteSlug) return `${prefix}${noteSlug}`;

  const response = await request.get(ROUTES.sitemap);
  if (!response.ok()) return undefined;
  const body = await response.text();
  for (const [, loc] of body.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const { pathname } = new URL(loc);
    if (pathname.startsWith(prefix)) return pathname;
  }
  return undefined;
}
