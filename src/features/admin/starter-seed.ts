import type { BlockInstance } from "@/blocks/types";
import { SAMPLE_NOTES } from "@/data/sample-notes";
import { slugify } from "@/features/folders/validation";

export interface StarterFolderRow {
  owner_id: string;
  slug: string;
  title: string;
  position: number;
  status: "published";
}

export interface StarterNoteRow {
  owner_id: string;
  slug: string;
  title: string;
  topic: string;
  tags: string[];
  blocks: BlockInstance[];
  status: "draft" | "published";
  published_at: string | null;
  position: number;
  folderSlug: string;
}

export function buildStarterSeed(
  ownerId: string,
  nowIso: string
): { folders: StarterFolderRow[]; notes: StarterNoteRow[] } {
  const topics = [...new Set(SAMPLE_NOTES.map((note) => note.topic))];
  const folders = topics.map((topic, index) => ({
    owner_id: ownerId,
    slug: slugify(topic),
    title: topic,
    position: index,
    status: "published" as const,
  }));

  const positionByTopic = new Map<string, number>();
  const notes = SAMPLE_NOTES.map((note) => {
    const position = positionByTopic.get(note.topic) ?? 0;
    positionByTopic.set(note.topic, position + 1);
    return {
      owner_id: ownerId,
      slug: note.slug,
      title: note.title,
      topic: note.topic,
      tags: note.tags,
      blocks: note.blocks,
      status: note.status,
      published_at: note.status === "published" ? nowIso : null,
      position,
      folderSlug: slugify(note.topic),
    };
  });

  return { folders, notes };
}
