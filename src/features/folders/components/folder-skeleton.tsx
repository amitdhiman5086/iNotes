import { LoadingRegion, SkeletonText } from "@/components/loading-region";
import { NoteListItem } from "@/features/notes/components/note-list-item";

const CARD_COUNT = 3;

export function FolderSkeleton({ label }: { label: string }) {
  return (
    <LoadingRegion label={label}>
      <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
        <SkeletonText className="w-40 text-sm" />

        <div className="space-y-2 rounded-xl border border-border bg-card px-5 py-4 shadow-xs">
          <SkeletonText className="w-56 font-hand text-4xl font-bold leading-tight" />
          <SkeletonText className="w-72 max-w-full text-sm leading-relaxed" />
        </div>

        <div className="space-y-3">
          <SkeletonText className="w-24 font-hand text-2xl font-bold" />
          <ul className="space-y-3">
            {Array.from({ length: CARD_COUNT }, (_, index) => (
              <li key={index}>
                <NoteListItem loading showThumbnail={index === 0} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </LoadingRegion>
  );
}
