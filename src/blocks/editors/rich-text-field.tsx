"use client";

import { useTranslations } from "next-intl";
import type { RichTextSpans } from "@/blocks/definitions/rich-text";
import { RepeatField } from "@/blocks/editors/repeat-field";
import { SelectField, TextAreaField } from "@/blocks/editors/fields";
import { BLOCK_LIMITS, EDITOR_UNSET_VALUE } from "@/config/constants";

const EMPHASES = ["bold", "italic", "highlight", "code"] as const;

const EMPHASIS_LABEL_KEYS = {
  bold: "emphasisBold",
  italic: "emphasisItalic",
  highlight: "emphasisHighlight",
  code: "emphasisCode",
} as const;

type Span = RichTextSpans[number];

function isEmphasis(value: string): value is (typeof EMPHASES)[number] {
  return EMPHASES.some((emphasis) => emphasis === value);
}

export function RichTextField({
  legend,
  spans,
  onCommit,
}: {
  legend: string;
  spans: RichTextSpans;
  onCommit: (next: RichTextSpans) => boolean;
}) {
  const t = useTranslations("BlockEditor");
  const emphasisOptions = [
    { value: EDITOR_UNSET_VALUE, label: t("emphasisNone") },
    ...EMPHASES.map((emphasis) => ({
      value: emphasis,
      label: t(EMPHASIS_LABEL_KEYS[emphasis]),
    })),
  ];

  return (
    <RepeatField<Span>
      legend={legend}
      itemLabel={(index) => t("spanLabel", { n: index + 1 })}
      addLabel={t("addSpan")}
      items={spans}
      min={1}
      max={BLOCK_LIMITS.spansMax}
      createItem={() => ({ text: t("newSpanText") })}
      onCommit={onCommit}
      renderItem={(span, index, commit) => (
        <div className="flex w-full min-w-0 flex-col gap-1.5">
          <div className="w-full min-w-0">
            <TextAreaField
              label={t("spanLabel", { n: index + 1 })}
              hideLabel
              value={span.text}
              maxLength={BLOCK_LIMITS.spanTextMax}
              onCommit={(text) => commit({ ...span, text })}
            />
          </div>
          <div className="w-full sm:w-32">
            <SelectField
              label={t("emphasisLabel")}
              hideLabel
              value={span.emphasis ?? EDITOR_UNSET_VALUE}
              options={emphasisOptions}
              onValueChange={(next) => {
                const { text } = span;
                commit(isEmphasis(next) ? { text, emphasis: next } : { text });
              }}
            />
          </div>
        </div>
      )}
    />
  );
}
