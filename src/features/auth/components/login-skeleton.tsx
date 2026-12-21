import { LoadingRegion, SkeletonText } from "@/components/loading-region";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Layout-matched Suspense fallback for `/login`.
 */
export function LoginCardSkeleton({ label }: { label: string }) {
  return (
    <LoadingRegion label={label} className="w-full max-w-md">
      <div className="space-y-4">
        <Card>
          <CardHeader className="space-y-1">
            <Skeleton className="mb-3 size-12 rounded-xl" />
            <SkeletonText className="w-40 font-hand text-3xl font-bold leading-none" />
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <SkeletonText className="w-12 text-sm leading-none font-medium" />
                <Skeleton className="h-8 w-full rounded-lg" />
              </div>
              <div className="space-y-1.5">
                <SkeletonText className="w-16 text-sm leading-none font-medium" />
                <Skeleton className="h-8 w-full rounded-lg" />
              </div>
              <Skeleton className="h-8 w-full rounded-lg" />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-center">
          <Skeleton className="h-7 w-32 rounded-lg" />
        </div>
      </div>
    </LoadingRegion>
  );
}
