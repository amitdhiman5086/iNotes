import type { BlockInstance } from "@/blocks/types";

export type NoteStatus = "draft" | "published";

export interface NoteThumbnail {
  kind: "arrow_flow" | "sketch";
  count: number;
}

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
  thumbnail?: NoteThumbnail;
}

export interface NoteRecord extends NoteSummary {
  blocks: BlockInstance[];
}

export type ReaderNote = Pick<
  NoteRecord,
  "slug" | "title" | "topic" | "tags" | "updatedAt" | "blocks"
>;
