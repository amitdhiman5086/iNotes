"use client";

import { useTranslations } from "next-intl";
import type { z } from "zod";
import type { flashcardPropsSchema } from "@/blocks/definitions/flashcard";
import { createTryChange, type EditorProps } from "@/blocks/editors/fields";
import { RichTextField } from "@/blocks/editors/rich-text-field";

type FlashcardProps = z.infer<typeof flashcardPropsSchema>;

export function FlashcardEditor({
  block,
  onChange,
  schema,
}: EditorProps<FlashcardProps>) {
  const t = useTranslations("BlockEditor");
  const tryChange = createTryChange(block, schema, onChange);

  return (
    <div className="space-y-3">
      <RichTextField
        legend={t("flashcardFront")}
        spans={block.props.front}
        onCommit={(front) => tryChange({ ...block.props, front })}
      />
      <RichTextField
        legend={t("flashcardBack")}
        spans={block.props.back}
        onCommit={(back) => tryChange({ ...block.props, back })}
      />
    </div>
  );
}
