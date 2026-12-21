import { LoadingRegion, SkeletonText } from "@/components/loading-region";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Layout-matched Suspense fallback for `/admin/new` metadata form.
 */
export function NewNoteSkeleton({ label }: { label: string }) {
  return (
    <LoadingRegion label={label}>
      <Card>
        <CardHeader>
          <SkeletonText className="w-40 font-hand text-2xl font-bold leading-snug" />
          <SkeletonText className="w-64 max-w-full text-sm" />
        </CardHeader>
        <CardContent>
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <SkeletonText className="w-12 text-sm leading-none font-medium" />
                <Skeleton className="h-8 w-full rounded-lg" />
              </div>
              <div className="space-y-1.5">
                <SkeletonText className="w-10 text-sm leading-none font-medium" />
                <Skeleton className="h-8 w-full rounded-lg" />
                <SkeletonText className="w-40 max-w-full text-xs" />
              </div>
              <div className="space-y-1.5">
                <SkeletonText className="w-12 text-sm leading-none font-medium" />
                <Skeleton className="h-8 w-full rounded-lg" />
              </div>
              <div className="space-y-1.5">
                <SkeletonText className="w-10 text-sm leading-none font-medium" />
                <Skeleton className="h-8 w-full rounded-lg" />
                <SkeletonText className="w-36 max-w-full text-xs" />
              </div>
              <div className="space-y-1.5">
                <SkeletonText className="w-24 text-sm leading-none font-medium" />
                <Skeleton className="h-8 w-full rounded-lg" />
              </div>
              <div className="flex items-center gap-3 sm:col-span-2">
                <Skeleton className="h-[18.4px] w-8 rounded-full" />
                <SkeletonText className="w-16 text-sm leading-none font-medium" />
              </div>
            </div>
            <Skeleton className="h-8 w-[140px] rounded-lg" />
          </div>
        </CardContent>
      </Card>
    </LoadingRegion>
  );
}

/**
 * Layout-matched Suspense fallback for `/admin/notes/[id]` ("The Canvas").
 */
export function StudioCanvasSkeleton({ label }: { label: string }) {
  return (
    <LoadingRegion label={label}>
      <div className="flex min-h-dvh flex-col">
        <div className="sticky top-0 z-30 border-b border-border bg-background/90 pt-[env(safe-area-inset-top)]">
          <div className="flex h-14 items-center gap-2 px-3 sm:px-4">
            <Skeleton className="size-7 rounded-lg max-md:size-11" />
            <SkeletonText className="hidden w-28 text-sm sm:block" />
            <div className="flex-1" />
            <Skeleton className="size-7 rounded-lg max-md:size-11" />
            <div className="flex items-center gap-2 pl-1">
              <Skeleton className="h-[18.4px] w-8 rounded-full" />
              <SkeletonText className="w-16 text-xs leading-none" />
            </div>
            <Skeleton className="size-7 rounded-lg max-md:size-11" />
          </div>
        </div>

        <div className="flex-1 px-3 pt-6 pb-24 sm:px-6 sm:pt-10">
          <div className="mx-auto w-full max-w-3xl rounded-xl border border-border bg-card px-5 py-8 shadow-xs sm:px-12 sm:py-12">
            <div className="space-y-3">
              <Skeleton className="h-7 w-28 rounded-md" />
              <SkeletonText className="w-3/4 font-hand text-4xl font-bold leading-tight sm:text-5xl" />
              <div className="flex items-center gap-1.5">
                <Skeleton className="h-5 w-14 rounded-full" />
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-6 w-24 rounded-md" />
              </div>
            </div>

            <Separator className="my-6" />

            <div className="space-y-5">
              <SkeletonText className="w-56 max-w-full font-hand text-2xl font-bold leading-snug" />
              <SkeletonText lines={3} className="text-base leading-relaxed" />
              <Skeleton className="aspect-[16/9] max-h-52 w-full rounded-lg" />
              <SkeletonText lines={2} className="text-base leading-relaxed" />
            </div>
          </div>
        </div>
      </div>
    </LoadingRegion>
  );
}
