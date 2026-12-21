import { LoadingRegion, SkeletonText } from "@/components/loading-region";
import { Skeleton } from "@/components/ui/skeleton";

const SPINE_COUNT = 3;
const CARD_COUNT = 3;

export function LibrarySkeleton({ label }: { label: string }) {
  return (
    <LoadingRegion
      label={label}
      className="mx-auto w-full max-w-4xl px-4 py-5 sm:px-6 sm:py-10"
    >
      <div className="mb-4 flex items-baseline gap-x-3">
        <Skeleton className="h-8 w-20" />
        <SkeletonText className="w-48 text-sm" />
      </div>
      <div className="-mx-4 mb-5 flex gap-3 overflow-hidden px-4 py-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0">
        {Array.from({ length: SPINE_COUNT }, (_, index) => (
          <Skeleton key={index} className="h-[5.25rem] w-44 shrink-0 sm:w-auto" />
        ))}
      </div>
      <Skeleton className="mb-3 h-11 w-full" />
      <div className="mb-5 flex gap-2 py-1">
        <Skeleton className="h-6 w-12 rounded-full" />
        <Skeleton className="h-6 w-20 rounded-full" />
        <Skeleton className="h-6 w-24 rounded-full" />
      </div>
      <div className="space-y-3">
        {Array.from({ length: CARD_COUNT }, (_, index) => (
          <Skeleton key={index} className="h-28 w-full rounded-xl" />
        ))}
      </div>
    </LoadingRegion>
  );
}
