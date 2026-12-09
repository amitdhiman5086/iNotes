"use client";

import { useTranslations } from "next-intl";
import type { z } from "zod";
import type { codePropsSchema } from "@/blocks/definitions/code";
import {
  createTryChange,
  TextAreaField,
  TextField,
  withOptional,
  type EditorProps,
} from "@/blocks/editors/fields";
import { BLOCK_LIMITS } from "@/config/constants";

type CodeProps = z.infer<typeof codePropsSchema>;

export function CodeEditor({
  block,
  onChange,
  schema,
}: EditorProps<CodeProps>) {
  const t = useTranslations("BlockEditor");
  const tryChange = createTryChange(block, schema, onChange);

  return (
    <div className="space-y-3">
      <TextAreaField
        label={t("codeSource")}
        value={block.props.code}
        maxLength={BLOCK_LIMITS.codeMax}
        mono
        onCommit={(code) => tryChange({ ...block.props, code })}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          label={t("codeLanguage")}
          value={block.props.language ?? ""}
          maxLength={BLOCK_LIMITS.languageMax}
          mono
          onCommit={(value) =>
            tryChange(withOptional(block.props, "language", value))
          }
        />
        <TextField
          label={t("codeFilename")}
          value={block.props.filename ?? ""}
          maxLength={BLOCK_LIMITS.filenameMax}
          mono
          onCommit={(value) =>
            tryChange(withOptional(block.props, "filename", value))
          }
        />
      </div>
    </div>
  );
}
