import { LoadingRegion, SkeletonText } from "@/components/loading-region";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const SKELETON_SERIES = [
  {
    titleWidth: "w-36",
    noteWidths: ["w-48 sm:w-56", "w-40 sm:w-44", "w-52 sm:w-64"],
  },
  {
    titleWidth: "w-28",
    noteWidths: ["w-44 sm:w-52", "w-36 sm:w-48"],
  },
] as const;

/**
 * Layout-matched Suspense fallback for `/admin` ("The Drawer") and `AdminLayout`.
 */
export function AdminDrawerSkeleton({ label }: { label: string }) {
  return (
    <LoadingRegion label={label}>
      <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <Skeleton className="size-10 shrink-0 rounded-lg" />
            <SkeletonText className="w-24 font-hand text-3xl font-bold leading-none" />
          </div>
          <div className="flex shrink-0 items-center gap-3 md:gap-2">
            <Skeleton className="h-11 w-28 rounded-lg md:h-7" />
            <Skeleton className="size-7 rounded-lg" />
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
          {SKELETON_SERIES.map((group, groupIndex) => (
            <div
              key={groupIndex}
              className={groupIndex > 0 ? "border-t border-border" : undefined}
            >
              <div className="flex items-center justify-between gap-3 bg-secondary/35 py-3 pr-4 pl-4 sm:pl-5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Skeleton className="h-4 w-1 shrink-0 rounded-full" />
                  <SkeletonText
                    className={cn(
                      "font-hand text-2xl font-bold leading-none",
                      group.titleWidth,
                    )}
                  />
                </div>
                <Skeleton className="size-7 shrink-0 rounded-lg" />
              </div>

              {group.noteWidths.map((rowWidth, rowIndex) => (
                <div
                  key={rowIndex}
                  className="flex items-center justify-between gap-3 border-t border-border/70 py-3 pr-4 pl-4 sm:pl-5"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Skeleton className="size-2.5 shrink-0 rounded-full" />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2.5">
                      <SkeletonText
                        className={cn(
                          "max-w-full font-hand text-xl font-bold leading-snug",
                          rowWidth,
                        )}
                      />
                      <SkeletonText className="w-14 shrink-0 font-mono text-xs" />
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-5">
                    <Skeleton className="h-[18.4px] w-8 rounded-full" />
                    <Skeleton className="size-7 rounded-lg" />
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </LoadingRegion>
  );
}
