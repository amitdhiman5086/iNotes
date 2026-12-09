import type { BlockInstance } from "@/blocks/types";

export type NoteStatus = "draft" | "published";

export interface NoteSummary {
  id: string;
  ownerId: string;
  folderId: string | null;
  slug: string;
  title: string;
  topic: string;
  tags: string[];
  status: NoteStatus;
  position: number;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

export interface NoteRecord extends NoteSummary {
  contentMd: string;
  blocks: BlockInstance[];
}

export type ReaderNote = Pick<
  NoteRecord,
  "slug" | "title" | "topic" | "tags" | "updatedAt" | "contentMd"
>;
