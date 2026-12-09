"use client";

import { useTranslations } from "next-intl";
import type { z } from "zod";
import type { togglePropsSchema } from "@/blocks/definitions/toggle";
import {
  createTryChange,
  TextField,
  type EditorProps,
} from "@/blocks/editors/fields";
import { BLOCK_LIMITS } from "@/config/constants";

type ToggleProps = z.infer<typeof togglePropsSchema>;

export function ToggleEditor({
  block,
  onChange,
  schema,
}: EditorProps<ToggleProps>) {
  const t = useTranslations("BlockEditor");
  const tryChange = createTryChange(block, schema, onChange);

  return (
    <TextField
      label={t("toggleSummary")}
      value={block.props.summary}
      maxLength={BLOCK_LIMITS.titleMax}
      onCommit={(summary) => tryChange({ ...block.props, summary })}
    />
  );
}
