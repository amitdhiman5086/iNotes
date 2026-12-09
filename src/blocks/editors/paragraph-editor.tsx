"use client";

import { useTranslations } from "next-intl";
import type { z } from "zod";
import type { paragraphPropsSchema } from "@/blocks/definitions/paragraph";
import { createTryChange, type EditorProps } from "@/blocks/editors/fields";
import { RichTextField } from "@/blocks/editors/rich-text-field";

type ParagraphProps = z.infer<typeof paragraphPropsSchema>;

export function ParagraphEditor({
  block,
  onChange,
  schema,
}: EditorProps<ParagraphProps>) {
  const t = useTranslations("BlockEditor");
  const tryChange = createTryChange(block, schema, onChange);

  return (
    <RichTextField
      legend={t("paragraphText")}
      spans={block.props.text}
      onCommit={(text) => tryChange({ ...block.props, text })}
    />
  );
}
