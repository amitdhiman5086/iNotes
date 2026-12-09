import type { MetadataRoute } from "next";
import { getFolderPath, getNotePath } from "@/config/constants";
import type { FolderRecord } from "@/features/folders/types";
import type { NoteSummary } from "@/features/notes/types";

export function buildSitemapEntries(
  origin: string,
  notes: readonly NoteSummary[],
  folders: readonly FolderRecord[]
): MetadataRoute.Sitemap {
  const latestUpdatedAt = [...notes, ...folders]
    .map((item) => item.updatedAt)
    .sort()
    .at(-1);

  return [
    {
      url: origin,
      ...(latestUpdatedAt ? { lastModified: latestUpdatedAt } : {}),
      changeFrequency: "weekly",
      priority: 1,
    },
    ...folders.map((folder) => ({
      url: `${origin}${getFolderPath(folder.slug)}`,
      lastModified: folder.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...notes.map((note) => ({
      url: `${origin}${getNotePath(note.slug)}`,
      lastModified: note.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
