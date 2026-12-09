"use client";

import { useTranslations } from "next-intl";
import type { z } from "zod";
import type { columnsPropsSchema } from "@/blocks/definitions/columns";
import {
  createTryChange,
  SelectField,
  type EditorProps,
} from "@/blocks/editors/fields";

type ColumnsProps = z.infer<typeof columnsPropsSchema>;

const COUNT_OPTIONS = ["2", "3"] as const;

export function ColumnsEditor({
  block,
  onChange,
  schema,
}: EditorProps<ColumnsProps>) {
  const t = useTranslations("BlockEditor");
  const tryChange = createTryChange(block, schema, onChange);
  const options = COUNT_OPTIONS.map((value) => ({
    value,
    label: t("columnsCountOption", { count: Number(value) }),
  }));

  return (
    <SelectField
      label={t("columnsCount")}
      value={String(block.props.count)}
      options={options}
      onValueChange={(value) =>
        tryChange({ ...block.props, count: Number(value) })
      }
    />
  );
}
