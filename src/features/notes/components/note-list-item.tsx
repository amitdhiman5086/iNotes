import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getNotePath } from "@/config/constants";
import { toIsoDate } from "@/features/notes/format";
import type { NoteSummary } from "@/features/notes/types";

export function NoteListItem({ note }: { note: NoteSummary }) {
  return (
    <Link
      href={getNotePath(note.slug)}
      className="group block px-5 py-5 transition-colors duration-150 hover:bg-secondary/55 sm:px-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="secondary">{note.topic}</Badge>
            {note.tags.map((tag) => (
              <Badge key={tag} variant="outline">
                #{tag}
              </Badge>
            ))}
          </div>
          <h2 className="font-hand text-3xl font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
            {note.title}
          </h2>
        </div>

        <div className="flex items-center gap-2 pt-1 text-xs font-semibold text-primary">
          <span className="font-mono text-muted-foreground">
            {toIsoDate(note.publishedAt ?? note.updatedAt)}
          </span>
          <ArrowRight
            className="size-4 transition-transform duration-150 group-hover:translate-x-0.5"
            strokeWidth={1.75}
          />
        </div>
      </div>
    </Link>
  );
}
