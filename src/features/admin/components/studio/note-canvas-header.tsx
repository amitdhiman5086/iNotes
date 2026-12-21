"use client";

import { useTranslations } from "next-intl";
import { NOTE_LIMITS } from "@/config/constants";
import { TagInput } from "@/features/admin/components/studio/tag-input";
import {
  joinTags,
  nextSlug,
  parseTags,
  type NoteMetaDraft,
} from "@/features/admin/studio/meta";

export function NoteCanvasHeader({
  draft,
  onChange,
}: {
  draft: NoteMetaDraft;
  onChange: (next: NoteMetaDraft) => void;
}) {
  const t = useTranslations("Studio");

  return (
    <header className="space-y-3">
      <input
        value={draft.topic}
        maxLength={NOTE_LIMITS.topicMax}
        aria-label={t("topicLabel")}
        placeholder={t("topicPlaceholder")}
        onChange={(event) => onChange({ ...draft, topic: event.target.value })}
        className="h-7 w-full max-w-xs rounded-md bg-transparent px-0 text-base font-bold uppercase tracking-wider text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:text-xs placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-muted-foreground focus-visible:bg-muted focus-visible:px-2"
      />
      <textarea
        value={draft.title}
        rows={1}
        maxLength={NOTE_LIMITS.titleMax}
        required
        aria-label={t("titleLabel")}
        placeholder={t("titlePlaceholder")}
        onChange={(event) => {
          const title = event.target.value.replace(/\n/g, " ");
          onChange({
            ...draft,
            title,
            slug: nextSlug(title, draft.slug, draft.slugTouched),
          });
        }}
        className="field-sizing-content w-full resize-none bg-transparent font-hand text-4xl font-bold leading-tight text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring placeholder:text-muted-foreground/60 sm:text-5xl"
      />
      <TagInput
        tags={parseTags(draft.tags)}
        onChange={(tags) => onChange({ ...draft, tags: joinTags(tags) })}
      />
    </header>
  );
}
