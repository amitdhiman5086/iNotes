import {
  buildFolderTree,
  flattenFolderTree,
  getDescendantIds,
} from "@/features/folders/tree";
import type { FolderRecord, FolderTreeNode } from "@/features/folders/types";
import type { NoteSummary } from "@/features/notes/types";

export interface DrawerFolderSection {
  folder: FolderRecord;
  depth: number;
  hasChildren: boolean;
  notes: NoteSummary[];
  blockedParentIds: Set<string>;
}

export interface AdminDrawerGroups {
  sections: DrawerFolderSection[];
  unfiled: NoteSummary[];
}

function indexTreeNodes(
  nodes: readonly FolderTreeNode[],
  map = new Map<string, FolderTreeNode>()
): Map<string, FolderTreeNode> {
  for (const node of nodes) {
    map.set(node.id, node);
    indexTreeNodes(node.children, map);
  }
  return map;
}

/** Groups owner notes under their folder hierarchy, placing remaining notes in `unfiled`. */
export function buildAdminDrawerGroups(
  notes: readonly NoteSummary[],
  folders: readonly FolderRecord[]
): AdminDrawerGroups {
  const tree = buildFolderTree(folders);
  const rows = flattenFolderTree(tree);
  const nodeById = indexTreeNodes(tree);
  const folderIds = new Set(rows.map(({ folder }) => folder.id));

  const notesByFolder = new Map<string, NoteSummary[]>();
  const unfiled: NoteSummary[] = [];

  for (const note of notes) {
    if (note.folderId && folderIds.has(note.folderId)) {
      const bucket = notesByFolder.get(note.folderId) ?? [];
      bucket.push(note);
      notesByFolder.set(note.folderId, bucket);
    } else {
      unfiled.push(note);
    }
  }

  const sections = rows.map(({ folder, depth }) => {
    const node = nodeById.get(folder.id);
    const blockedParentIds = node
      ? getDescendantIds(node)
      : new Set<string>();
    blockedParentIds.add(folder.id);

    return {
      folder,
      depth,
      hasChildren: (node?.children.length ?? 0) > 0,
      notes: notesByFolder.get(folder.id) ?? [],
      blockedParentIds,
    };
  });

  return { sections, unfiled };
}
