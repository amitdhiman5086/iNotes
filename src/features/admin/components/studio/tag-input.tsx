"use client";

import { useState, type KeyboardEvent } from "react";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { NOTE_LIMITS } from "@/config/constants";

export function TagInput({
  tags,
  onChange,
}: {
  tags: readonly string[];
  onChange: (next: string[]) => void;
}) {
  const t = useTranslations("Studio");
  const [value, setValue] = useState("");
  const full = tags.length >= NOTE_LIMITS.tagsMax;

  function commit() {
    const tag = value.trim().replace(/^#/, "");
    setValue("");
    if (!tag || tags.includes(tag) || full) return;
    onChange([...tags, tag]);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      commit();
    } else if (event.key === "Backspace" && value === "" && tags.length) {
      onChange(tags.slice(0, -1));
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {tags.map((tag) => (
        <Badge
          key={tag}
          variant="outline"
          className="gap-1 overflow-visible pr-1"
        >
          #{tag}
          <button
            type="button"
            aria-label={t("tagRemoveAria", { tag })}
            onClick={() => onChange(tags.filter((item) => item !== tag))}
            className="hit-area relative rounded-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <X className="size-3" strokeWidth={2} />
          </button>
        </Badge>
      ))}
      {full ? null : (
        <input
          value={value}
          maxLength={NOTE_LIMITS.tagMax}
          aria-label={t("tagAddAria")}
          placeholder={t("tagAddPlaceholder")}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={commit}
          className="h-6 w-24 rounded-md bg-transparent px-1.5 text-base text-foreground placeholder:text-muted-foreground focus-visible:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:text-xs"
        />
      )}
    </div>
  );
}
