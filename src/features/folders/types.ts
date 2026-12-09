export type FolderStatus = "draft" | "published";

export interface FolderRecord {
  id: string;
  ownerId: string;
  parentId: string | null;
  slug: string;
  title: string;
  description: string | null;
  position: number;
  status: FolderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface FolderTreeNode extends FolderRecord {
  children: FolderTreeNode[];
}
