import Link from "next/link";
import { useTranslations } from "next-intl";
import { cn } from "cn";
import { SkeletonText } from "@/components/loading-region";
import { getFolderPath } from "@/config/constants";
import { getSeriesToneClass } from "@/config/theme";
import { SeriesProgress } from "@/features/folders/components/series-progress";
import type { SeriesSummary } from "@/features/folders/series";

const SERIES_LIST_CLASS =
  "-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 py-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0";

const SERIES_CARD_CLASS =
  "relative flex h-full flex-col gap-2 overflow-hidden rounded-lg border border-border bg-card py-3 pr-3 pl-5 shadow-xs";

export type SeriesListProps =
  | { loading: true; count?: number }
  | { loading?: false; series: SeriesSummary[] };

function SeriesListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="mb-5">
      <ul className={cn(SERIES_LIST_CLASS, "overflow-hidden")}>
        {Array.from({ length: count }, (_, index) => (
          <li key={index} className="w-44 shrink-0 snap-start sm:w-auto">
            <div className={SERIES_CARD_CLASS}>
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-2 bg-border"
              />
              <SkeletonText className="w-4/5 font-hand text-xl font-bold leading-tight" />
              <SkeletonText className="w-16 text-xs" />
              <div className="h-0.5 w-full rounded-full bg-border" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SeriesListLoaded({ series }: { series: SeriesSummary[] }) {
  const t = useTranslations("Library");
  if (series.length === 0) return null;

  return (
    <section aria-label={t("seriesListAria")} className="mb-5">
      <h2 className="sr-only">{t("seriesHeading")}</h2>
      <ul className={SERIES_LIST_CLASS}>
        {series.map((item) => (
          <li key={item.id} className="w-44 shrink-0 snap-start sm:w-auto">
            <Link
              href={getFolderPath(item.slug)}
              className={cn(
                SERIES_CARD_CLASS,
                "group transition-colors duration-(--dur-fast) hover:bg-secondary/55 active:bg-secondary",
              )}
            >
              <span
                aria-hidden="true"
                className={`absolute inset-y-0 left-0 w-2 ${getSeriesToneClass(item.tone)}`}
              />
              <span className="truncate font-hand text-xl font-bold leading-tight text-foreground group-hover:text-primary">
                {item.title}
              </span>
              <span className="text-xs text-muted-foreground">
                {t("noteCount", { count: item.noteCount })}
              </span>
              <SeriesProgress title={item.title} noteSlugs={item.noteSlugs} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SeriesList(props: SeriesListProps) {
  if (props.loading) {
    return <SeriesListSkeleton count={props.count} />;
  }
  return <SeriesListLoaded series={props.series} />;
}
