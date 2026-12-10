import type { ReactNode } from "react";
import { cn } from "cn";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Accessible wrapper for a Suspense skeleton fallback. Screen readers hear
 * `label` once; the skeleton shapes stay out of the accessibility tree.
 */
export function LoadingRegion({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

/**
 * Text placeholder. Each line takes the full line-height of the text it
 * replaces (set the same `text-*` / `leading-*` classes), so swapping in the
 * real text does not shift the layout.
 */
export function SkeletonText({
  lines = 1,
  className,
  lastLineClassName = "w-3/5",
}: {
  lines?: number;
  className?: string;
  lastLineClassName?: string;
}) {
  return (
    <div className={className}>
      {Array.from({ length: lines }, (_, index) => (
        <div key={index} className="flex h-[1lh] items-center">
          <Skeleton
            className={cn(
              "h-[0.7em] w-full rounded-sm",
              lines > 1 && index === lines - 1 && lastLineClassName,
            )}
          />
        </div>
      ))}
    </div>
  );
}
