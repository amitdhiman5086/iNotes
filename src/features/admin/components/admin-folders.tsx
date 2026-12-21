import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { FOLDER_INDENT_REM, getFolderPath } from "@/config/constants";
import { DeleteFolderButton } from "@/features/admin/components/delete-folder-button";
import {
  FolderFormDialog,
  type ParentOption,
} from "@/features/admin/components/folder-form-dialog";
import {
  buildFolderTree,
  flattenFolderTree,
  getDescendantIds,
} from "@/features/folders/tree";
import type { FolderRecord, FolderTreeNode } from "@/features/folders/types";

function findNode(
  nodes: readonly FolderTreeNode[],
  id: string
): FolderTreeNode | undefined {
  for (const node of nodes) {
    const hit = node.id === id ? node : findNode(node.children, id);
    if (hit) return hit;
  }
  return undefined;
}

export function AdminFolders({
  folders,
}: {
  folders: FolderRecord[] | null;
}) {
  const t = useTranslations("Admin");

  if (!folders) {
    return (
      <Card>
        <CardHeader>
          <CardTitle as="h2" className="font-hand text-2xl font-bold">
            {t("foldersTitle")}
          </CardTitle>
          <CardDescription role="alert">{t("foldersLoadError")}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const tree = buildFolderTree(folders);
  const rows = flattenFolderTree(tree);
  const allOptions: ParentOption[] = rows.map(({ folder, depth }) => ({
    id: folder.id,
    title: folder.title,
    depth,
  }));

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="space-y-1">
          <CardTitle as="h2" className="font-hand text-2xl font-bold">
            {t("foldersTitle")}
          </CardTitle>
          <CardDescription>{t("foldersDescription")}</CardDescription>
        </div>
        <FolderFormDialog mode="create" parentOptions={allOptions} />
      </CardHeader>
      <CardContent className="space-y-0 px-0">
        {rows.length === 0 ? (
          <p className="px-5 py-4 text-sm text-muted-foreground">
            {t("foldersEmpty")}
          </p>
        ) : null}
        {rows.map(({ folder, depth }, idx) => {
          const node = findNode(tree, folder.id);
          const blocked = node ? getDescendantIds(node) : new Set<string>();
          blocked.add(folder.id);
          const isPublished = folder.status === "published";

          return (
            <div key={folder.id}>
              {idx > 0 ? <Separator /> : null}
              <div
                className="flex items-center justify-between gap-4 py-3 pr-5"
                style={{ paddingLeft: `${FOLDER_INDENT_REM * (depth + 1)}rem` }}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={isPublished ? "default" : "secondary"}
                      className="min-w-[76px] justify-center"
                    >
                      {isPublished ? t("statusPublished") : t("statusDraft")}
                    </Badge>
                    <span className="font-mono text-xs text-muted-foreground">
                      {t("folderPosition", { position: folder.position })}
                    </span>
                  </div>
                  <p className="truncate font-hand text-xl font-bold text-foreground">
                    {folder.title}
                  </p>
                  <p className="truncate font-mono text-xs text-muted-foreground">
                    {getFolderPath(folder.slug)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <FolderFormDialog
                    mode="edit"
                    folder={folder}
                    parentOptions={allOptions.filter(
                      (option) => !blocked.has(option.id)
                    )}
                  />
                  <DeleteFolderButton
                    folderId={folder.id}
                    title={folder.title}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
