import type { MetadataRoute } from "next";
import { getNotePath } from "@/config/constants";
import { getPublishedSampleNotes } from "@/data/sample-notes";
import { resolveAppOrigin } from "@/lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = resolveAppOrigin();
  const publishedNotes = getPublishedSampleNotes();
  const latestUpdatedAt = publishedNotes
    .map((note) => note.updatedAt)
    .sort()
    .at(-1);

  return [
    {
      url: origin,
      ...(latestUpdatedAt ? { lastModified: latestUpdatedAt } : {}),
      changeFrequency: "weekly",
      priority: 1,
    },
    ...publishedNotes.map((note) => ({
      url: `${origin}${getNotePath(note.slug)}`,
      lastModified: note.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
