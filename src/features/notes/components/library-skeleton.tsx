import { LoadingRegion, SkeletonText } from "@/components/loading-region";
import { Skeleton } from "@/components/ui/skeleton";
import { SeriesList } from "@/features/folders/components/series-list";
import { NoteListItem } from "@/features/notes/components/note-list-item";

const SPINE_COUNT = 3;
const CARD_COUNT = 4;
const TOPIC_PILL_WIDTHS = ["w-12", "w-20", "w-24"] as const;

export function LibrarySkeleton({ label }: { label: string }) {
  return (
    <LoadingRegion label={label}>
      <div className="mx-auto w-full max-w-4xl px-4 py-5 sm:px-6 sm:py-10">
        <div className="mb-4 flex flex-wrap items-baseline gap-x-3">
          <SkeletonText className="w-20 font-hand text-3xl font-bold leading-none" />
          <SkeletonText className="w-72 max-w-full text-sm" />
        </div>

        <div className="mb-5 h-[4.75rem]">
          <div className="flex h-full items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-xs">
            <div className="min-w-0 flex-1">
              <SkeletonText className="w-16 text-xs" />
              <SkeletonText className="w-56 max-w-full font-hand text-2xl font-bold leading-snug" />
            </div>
            <Skeleton className="size-4 shrink-0 rounded-sm" />
          </div>
        </div>

        <SeriesList loading count={SPINE_COUNT} />

        <div className="mb-5 space-y-3">
          <Skeleton className="h-11 w-full rounded-lg border border-border bg-card" />
          <div className="-mx-4 flex items-center gap-2 overflow-hidden px-4 py-1 sm:mx-0 sm:px-0">
            {TOPIC_PILL_WIDTHS.map((width) => (
              <Skeleton
                key={width}
                className={`h-[1.625rem] shrink-0 rounded-full ${width}`}
              />
            ))}
          </div>
        </div>

        <ul className="space-y-3">
          {Array.from({ length: CARD_COUNT }, (_, index) => (
            <li key={index}>
              <NoteListItem loading showThumbnail={index === 0} />
            </li>
          ))}
        </ul>
      </div>
    </LoadingRegion>
  );
}
