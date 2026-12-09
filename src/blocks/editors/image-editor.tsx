"use client";

import { useTranslations } from "next-intl";
import type { z } from "zod";
import type { imagePropsSchema } from "@/blocks/definitions/image";
import {
  createTryChange,
  omitKey,
  TextField,
  withOptional,
  type EditorProps,
} from "@/blocks/editors/fields";
import { BLOCK_LIMITS } from "@/config/constants";

type ImageProps = z.infer<typeof imagePropsSchema>;

export function ImageEditor({
  block,
  onChange,
  schema,
}: EditorProps<ImageProps>) {
  const t = useTranslations("BlockEditor");
  const tryChange = createTryChange(block, schema, onChange);
  const { storagePath, url } = block.props;

  function commitUrl(value: string): boolean {
    if (value === "") return tryChange(withOptional(block.props, "url", ""));
    return tryChange({ ...omitKey(block.props, "storagePath"), url: value });
  }

  return (
    <div className="space-y-3">
      {storagePath ? (
        <p className="break-all font-mono text-xs text-muted-foreground">
          {t("imageStoragePath", { path: storagePath })}
        </p>
      ) : null}
      <TextField
        label={t("imageUrl")}
        value={url ?? ""}
        onCommit={commitUrl}
        mono
      />
      <TextField
        label={t("imageAlt")}
        value={block.props.alt}
        maxLength={BLOCK_LIMITS.altMax}
        onCommit={(alt) => tryChange({ ...block.props, alt })}
      />
      <TextField
        label={t("imageCaption")}
        value={block.props.caption ?? ""}
        maxLength={BLOCK_LIMITS.captionMax}
        onCommit={(value) =>
          tryChange(withOptional(block.props, "caption", value))
        }
      />
    </div>
  );
}
