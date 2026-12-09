"use client";

import { useTranslations } from "next-intl";
import type { z } from "zod";
import type {
  arrowFlowPropsSchema,
  DiagramNode,
} from "@/blocks/definitions/arrow-flow";
import {
  createTryChange,
  omitKey,
  SelectField,
  TextField,
  withOptional,
  type EditorProps,
} from "@/blocks/editors/fields";
import { RepeatField } from "@/blocks/editors/repeat-field";
import { BLOCK_LIMITS, EDITOR_UNSET_VALUE } from "@/config/constants";

type DiagramProps = z.infer<typeof arrowFlowPropsSchema>;

const STYLE_MODES = ["sketch", "technical"] as const;

function isStyleMode(value: string): value is (typeof STYLE_MODES)[number] {
  return STYLE_MODES.some((mode) => mode === value);
}

export function DiagramEditor({
  block,
  onChange,
  schema,
  minNodes,
}: EditorProps<DiagramProps> & { minNodes: number }) {
  const t = useTranslations("BlockEditor");
  const tryChange = createTryChange(block, schema, onChange);
  const styleOptions = [
    { value: EDITOR_UNSET_VALUE, label: t("diagramStyleDefault") },
    { value: "sketch", label: t("diagramStyleSketch") },
    { value: "technical", label: t("diagramStyleTechnical") },
  ];

  function commitStyle(value: string): boolean {
    const rest = omitKey(block.props, "styleMode");
    return tryChange(isStyleMode(value) ? { ...rest, styleMode: value } : rest);
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          label={t("diagramCaption")}
          value={block.props.caption ?? ""}
          maxLength={BLOCK_LIMITS.captionMax}
          onCommit={(value) =>
            tryChange(withOptional(block.props, "caption", value))
          }
        />
        <SelectField
          label={t("diagramStyle")}
          value={block.props.styleMode ?? EDITOR_UNSET_VALUE}
          options={styleOptions}
          onValueChange={commitStyle}
        />
      </div>
      <RepeatField<DiagramNode>
        legend={t("diagramNodes")}
        itemLabel={(index) => t("diagramNodeLabel", { n: index + 1 })}
        addLabel={t("addDiagramNode")}
        items={block.props.nodes}
        min={minNodes}
        max={BLOCK_LIMITS.diagramNodesMax}
        createItem={() => ({ label: t("newNodeLabel") })}
        onCommit={(nodes) => tryChange({ ...block.props, nodes })}
        renderItem={(node, index, commit) => (
          <div className="grid gap-1.5 sm:grid-cols-2">
            <TextField
              label={t("diagramNodeLabelField", { n: index + 1 })}
              hideLabel
              value={node.label}
              maxLength={BLOCK_LIMITS.diagramLabelMax}
              onCommit={(label) => commit({ ...node, label })}
            />
            <TextField
              label={t("diagramNodeSubField", { n: index + 1 })}
              hideLabel
              value={node.sub ?? ""}
              maxLength={BLOCK_LIMITS.diagramSubMax}
              onCommit={(sub) => {
                const { label } = node;
                return commit(sub === "" ? { label } : { label, sub });
              }}
            />
          </div>
        )}
      />
    </div>
  );
}
