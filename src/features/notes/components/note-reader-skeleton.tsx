import { LoadingRegion, SkeletonText } from "@/components/loading-region";
import { Skeleton } from "@/components/ui/skeleton";

export function NoteReaderSkeleton({ label }: { label: string }) {
  return (
    <LoadingRegion label={label}>
      <div className="h-12 border-b border-border" />
      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
        <div className="space-y-4 rounded-xl border border-border bg-card px-5 py-7 sm:px-10 sm:py-9">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-12 w-4/5" />
          <SkeletonText lines={4} className="pt-4 text-base leading-7" />
        </div>
      </div>
    </LoadingRegion>
  );
}
