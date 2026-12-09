import type { MetadataRoute } from "next";
import { loadPublicLibrary } from "@/features/notes/public-data";
import { buildSitemapEntries } from "@/lib/sitemap-entries";
import { resolveAppOrigin } from "@/lib/site-url";
import { getPublicSupabaseClient } from "@/lib/supabase/public";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const client = await getPublicSupabaseClient();
  const { notes, folders } = await loadPublicLibrary(client);
  return buildSitemapEntries(resolveAppOrigin(), notes, folders);
}
