"use client";

import { useTranslations } from "next-intl";
import type { z } from "zod";
import type { listPropsSchema } from "@/blocks/definitions/list";
import type { RichTextSpans } from "@/blocks/definitions/rich-text";
import {
  createTryChange,
  SwitchField,
  type EditorProps,
} from "@/blocks/editors/fields";
import { RepeatField } from "@/blocks/editors/repeat-field";
import { RichTextField } from "@/blocks/editors/rich-text-field";
import { BLOCK_LIMITS } from "@/config/constants";

type ListProps = z.infer<typeof listPropsSchema>;

export function ListEditor({
  block,
  onChange,
  schema,
}: EditorProps<ListProps>) {
  const t = useTranslations("BlockEditor");
  const tryChange = createTryChange(block, schema, onChange);

  return (
    <div className="space-y-3">
      <SwitchField
        label={t("listOrdered")}
        checked={block.props.ordered}
        onCheckedChange={(ordered) => tryChange({ ...block.props, ordered })}
      />
      <RepeatField<RichTextSpans>
        legend={t("listItems")}
        itemLabel={(index) => t("listItemLabel", { n: index + 1 })}
        addLabel={t("addListItem")}
        items={block.props.items}
        min={1}
        max={BLOCK_LIMITS.listItemsMax}
        createItem={() => [{ text: t("newItemText") }]}
        onCommit={(items) => tryChange({ ...block.props, items })}
        renderItem={(item, index, commit) => (
          <RichTextField
            legend={t("listItemLabel", { n: index + 1 })}
            spans={item}
            onCommit={commit}
          />
        )}
      />
    </div>
  );
}
