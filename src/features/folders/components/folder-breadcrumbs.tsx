import { Fragment } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { ROUTES, getFolderPath } from "@/config/constants";
import type { FolderRecord } from "@/features/folders/types";

export function FolderBreadcrumbs({
  trail,
  current,
}: {
  trail: FolderRecord[];
  current?: string;
}) {
  const t = useTranslations("Folders");
  const ancestors = current ? trail : trail.slice(0, -1);
  const page = current ?? trail.at(-1)?.title;

  return (
    <Breadcrumb aria-label={t("breadcrumbAria")}>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink render={<Link href={ROUTES.home} />}>
            {t("library")}
          </BreadcrumbLink>
        </BreadcrumbItem>
        {ancestors.map((folder) => (
          <Fragment key={folder.id}>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href={getFolderPath(folder.slug)} />}>
                {folder.title}
              </BreadcrumbLink>
            </BreadcrumbItem>
          </Fragment>
        ))}
        {page ? (
          <>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{page}</BreadcrumbPage>
            </BreadcrumbItem>
          </>
        ) : null}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
