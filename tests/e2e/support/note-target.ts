import type { APIRequestContext } from "@playwright/test";
import { ROUTES } from "@/config/constants";
import { getE2EEnv } from "./env";

export const NO_NOTE_SKIP_REASON =
  "No published note: set E2E_NOTE_SLUG or publish a note";

export async function listNotePaths(
  request: APIRequestContext,
): Promise<string[]> {
  const prefix = `${ROUTES.notes}/`;
  const { noteSlug } = getE2EEnv();
  if (noteSlug) return [`${prefix}${noteSlug}`];

  const response = await request.get(ROUTES.sitemap);
  if (!response.ok()) return [];
  const body = await response.text();
  return [...body.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map(([, loc]) => new URL(loc).pathname)
    .filter((pathname) => pathname.startsWith(prefix));
}

export async function resolveNotePath(
  request: APIRequestContext,
): Promise<string | undefined> {
  return (await listNotePaths(request))[0];
}
