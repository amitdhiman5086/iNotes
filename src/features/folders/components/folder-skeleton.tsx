import { LoadingRegion } from "@/components/loading-region";
import { Skeleton } from "@/components/ui/skeleton";

const CARD_COUNT = 3;

export function FolderSkeleton({ label }: { label: string }) {
  return (
    <LoadingRegion
      label={label}
      className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-10"
    >
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-20 w-full rounded-xl" />
      <div className="space-y-3">
        {Array.from({ length: CARD_COUNT }, (_, index) => (
          <Skeleton key={index} className="h-28 w-full rounded-xl" />
        ))}
      </div>
    </LoadingRegion>
  );
}
