"use client";

import { useTranslations } from "next-intl";
import type { headingPropsSchema } from "@/blocks/definitions/heading";
import {
  createTryChange,
  SelectField,
  TextField,
  type EditorProps,
} from "@/blocks/editors/fields";
import { BLOCK_LIMITS } from "@/config/constants";
import type { z } from "zod";

type HeadingProps = z.infer<typeof headingPropsSchema>;

const LEVELS = ["1", "2", "3"] as const;

export function HeadingEditor({
  block,
  onChange,
  schema,
}: EditorProps<HeadingProps>) {
  const t = useTranslations("BlockEditor");
  const tryChange = createTryChange(block, schema, onChange);
  const levelOptions = LEVELS.map((level) => ({
    value: level,
    label: t("headingLevelOption", { level }),
  }));

  return (
    <div className="space-y-3">
      <TextField
        label={t("headingText")}
        value={block.props.text}
        maxLength={BLOCK_LIMITS.headingMax}
        onCommit={(text) => tryChange({ ...block.props, text })}
      />
      <SelectField
        label={t("headingLevel")}
        value={String(block.props.level)}
        options={levelOptions}
        onValueChange={(level) =>
          tryChange({ ...block.props, level: Number(level) })
        }
      />
    </div>
  );
}
