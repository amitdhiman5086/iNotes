import { LoadingRegion, SkeletonText } from "@/components/loading-region";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { getDiagramDimensions } from "@/features/notes/diagram-layout";

const MOBILE_DIAGRAM_NODES = 4;
const DESKTOP_DIAGRAM_NODES = 6;
const TOC_ROWS = ["w-4/5", "w-3/5", "w-2/3"] as const;

export function NoteReaderSkeleton({ label }: { label: string }) {
  const stack = getDiagramDimensions(MOBILE_DIAGRAM_NODES, "stack");
  const grid = getDiagramDimensions(DESKTOP_DIAGRAM_NODES, "grid");

  return (
    <LoadingRegion label={label}>
      <div className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-sm">
        <div className="mx-auto flex h-12 w-full max-w-3xl items-center gap-2 px-4 sm:px-6 lg:max-w-5xl">
          <Skeleton className="size-7 shrink-0 rounded-md" />
          <SkeletonText className="w-32 flex-1 text-sm" />
          <Skeleton className="h-6 w-20 shrink-0 rounded-full" />
          <Skeleton className="size-7 shrink-0 rounded-md" />
        </div>
      </div>

      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10 lg:grid lg:max-w-5xl lg:grid-cols-[minmax(0,1fr)_12rem] lg:gap-8">
        <div className="min-w-0">
          <div className="rounded-xl border border-border bg-card px-5 py-7 shadow-xs sm:px-10 sm:py-9">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Skeleton className="h-5 w-20 rounded-4xl" />
                  <Skeleton className="h-5 w-16 rounded-4xl" />
                  <Skeleton className="h-5 w-14 rounded-4xl" />
                </div>
                <SkeletonText className="w-20 font-mono text-xs" />
              </div>

              <SkeletonText className="w-4/5 font-hand text-4xl font-bold leading-tight sm:text-5xl" />
            </div>

            <Separator className="my-5" />

            <div className="space-y-4">
              <SkeletonText lines={3} className="text-base leading-7" />

              <div className="my-6 min-w-0 rounded-xl border border-border bg-secondary/75 p-4">
                <div className="mb-3 flex items-start justify-between gap-2">
                  <SkeletonText className="w-44 font-hand text-xl font-bold" />
                  <Skeleton className="h-7 w-14 shrink-0 rounded-lg" />
                </div>
                <Skeleton
                  className="w-full rounded-lg sm:hidden"
                  style={{ aspectRatio: `${stack.width}/${stack.height}` }}
                />
                <Skeleton
                  className="hidden w-full rounded-lg sm:block"
                  style={{ aspectRatio: `${grid.width}/${grid.height}` }}
                />
              </div>

              <SkeletonText className="w-56 font-hand text-3xl font-bold leading-tight" />
              <SkeletonText lines={3} className="text-base leading-7" />
            </div>
          </div>
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-20 space-y-2">
            <SkeletonText className="w-24 text-xs" />
            <div className="space-y-2 border-l border-border pl-3">
              {TOC_ROWS.map((width) => (
                <SkeletonText key={width} className={`${width} text-sm`} />
              ))}
            </div>
          </div>
        </aside>
      </div>
    </LoadingRegion>
  );
}
