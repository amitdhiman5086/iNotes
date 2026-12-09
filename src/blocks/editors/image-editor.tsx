"use client";

import { useState } from "react";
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
import { Button } from "@/components/ui/button";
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
  const [replacedPath, setReplacedPath] = useState<string | null>(null);

  function commitUrl(value: string): boolean {
    if (value === "") return tryChange(withOptional(block.props, "url", ""));
    const applied = tryChange({
      ...omitKey(block.props, "storagePath"),
      url: value,
    });
    if (applied && storagePath) setReplacedPath(storagePath);
    return applied;
  }

  function restoreStored() {
    if (!replacedPath) return;
    const restored = tryChange({
      ...omitKey(block.props, "url"),
      storagePath: replacedPath,
    });
    if (restored) setReplacedPath(null);
  }

  return (
    <div className="space-y-3">
      {storagePath ? (
        <p className="break-all font-mono text-xs text-muted-foreground">
          {t("imageStoragePath", { path: storagePath })}
        </p>
      ) : null}
      {!storagePath && replacedPath ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={restoreStored}
        >
          {t("imageUseStored")}
        </Button>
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
