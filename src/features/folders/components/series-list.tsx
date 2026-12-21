import Link from "next/link";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getFolderPath } from "@/config/constants";
import type { FolderTreeNode } from "@/features/folders/types";

export function SeriesList({ series }: { series: FolderTreeNode[] }) {
  const t = useTranslations("Library");

  return (
    <section aria-label={t("seriesListAria")} className="mb-6 space-y-3">
      <h2 className="font-hand text-2xl font-bold text-foreground">
        {t("seriesHeading")}
      </h2>
      {series.length === 0 ? (
        <div className="rounded-xl border border-border bg-card px-6 py-10 text-center shadow-xs">
          <p className="font-hand text-2xl font-bold text-foreground">
            {t("seriesEmptyTitle")}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("seriesEmptyDescription")}
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {series.map((node) => (
            <Link
              key={node.id}
              href={getFolderPath(node.slug)}
              className="group block"
            >
              <Card className="h-full transition-colors duration-150 group-hover:bg-secondary/55 group-active:bg-secondary">
                <CardHeader>
                  <CardTitle as="h3" className="font-hand text-2xl font-bold group-hover:text-primary">
                    {node.title}
                  </CardTitle>
                  {node.description ? (
                    <CardDescription>{node.description}</CardDescription>
                  ) : null}
                  <Badge variant="secondary" className="w-fit">
                    {t("chapterCount", { count: node.children.length })}
                  </Badge>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
