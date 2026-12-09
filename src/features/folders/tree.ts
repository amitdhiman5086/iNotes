import type { FolderRecord, FolderTreeNode } from "@/features/folders/types";

function compareFolders(a: FolderRecord, b: FolderRecord): number {
  return a.position - b.position || a.title.localeCompare(b.title);
}

function createsCycle(
  nodeId: string,
  candidateParentId: string,
  parentById: Map<string, string | null>
): boolean {
  let cursor: string | null | undefined = candidateParentId;
  const visited = new Set<string>([nodeId]);
  while (cursor) {
    if (visited.has(cursor)) {
      return true;
    }
    visited.add(cursor);
    cursor = parentById.get(cursor);
  }
  return false;
}

export function buildFolderTree(
  folders: readonly FolderRecord[]
): FolderTreeNode[] {
  const sorted = [...folders].sort(compareFolders);
  const nodesById = new Map<string, FolderTreeNode>();
  const parentById = new Map<string, string | null>();

  for (const folder of sorted) {
    nodesById.set(folder.id, { ...folder, children: [] });
    parentById.set(folder.id, folder.parentId);
  }

  const roots: FolderTreeNode[] = [];
  for (const folder of sorted) {
    const node = nodesById.get(folder.id);
    if (!node) continue;

    const parent =
      folder.parentId &&
      !createsCycle(folder.id, folder.parentId, parentById)
        ? nodesById.get(folder.parentId)
        : undefined;

    if (parent) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

export interface FlatFolderRow {
  folder: FolderRecord;
  depth: number;
}

export function flattenFolderTree(
  nodes: readonly FolderTreeNode[],
  depth = 0
): FlatFolderRow[] {
  return nodes.flatMap((node) => [
    { folder: node, depth },
    ...flattenFolderTree(node.children, depth + 1),
  ]);
}

export function getDescendantIds(node: FolderTreeNode): Set<string> {
  const ids = new Set<string>();
  const stack = [...node.children];
  for (let next = stack.pop(); next; next = stack.pop()) {
    ids.add(next.id);
    stack.push(...next.children);
  }
  return ids;
}
