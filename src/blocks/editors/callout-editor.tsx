"use client";

import { useTranslations } from "next-intl";
import type { z } from "zod";
import type { calloutPropsSchema } from "@/blocks/definitions/callout";
import {
  createTryChange,
  SelectField,
  TextField,
  withOptional,
  type EditorProps,
} from "@/blocks/editors/fields";
import { RichTextField } from "@/blocks/editors/rich-text-field";
import { BLOCK_LIMITS } from "@/config/constants";

type CalloutProps = z.infer<typeof calloutPropsSchema>;

const VARIANT_LABEL_KEYS = {
  example: "calloutVariantExample",
  factcheck: "calloutVariantFactcheck",
  tip: "calloutVariantTip",
  warning: "calloutVariantWarning",
} as const;

export function CalloutEditor({
  block,
  onChange,
  schema,
}: EditorProps<CalloutProps>) {
  const t = useTranslations("BlockEditor");
  const tryChange = createTryChange(block, schema, onChange);
  const variantOptions = Object.entries(VARIANT_LABEL_KEYS).map(
    ([value, key]) => ({ value, label: t(key) })
  );

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField
          label={t("calloutVariant")}
          value={block.props.variant}
          options={variantOptions}
          onValueChange={(variant) => tryChange({ ...block.props, variant })}
        />
        <TextField
          label={t("calloutTitle")}
          value={block.props.title ?? ""}
          maxLength={BLOCK_LIMITS.titleMax}
          onCommit={(value) =>
            tryChange(withOptional(block.props, "title", value))
          }
        />
      </div>
      <RichTextField
        legend={t("calloutText")}
        spans={block.props.text}
        onCommit={(text) => tryChange({ ...block.props, text })}
      />
    </div>
  );
}
