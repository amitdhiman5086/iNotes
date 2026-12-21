import { z } from "zod";
import { DiagramEditor } from "@/blocks/editors/diagram-editor";
import { defineBlock, type BlockInstance } from "@/blocks/types";
import { toPropSchema, zodGuard } from "@/blocks/definitions/shared";
import { BLOCK_LIMITS } from "@/config/constants";
import type { DiagramStyle } from "@/config/theme";
import {
  DiagramModeSlot,
  DiagramModeToggle,
} from "@/features/notes/components/note-reader-controls";
import { SketchDiagram } from "@/features/notes/components/sketch-diagram";

export const diagramNodeSchema = z.strictObject({
  label: z.string().min(1).max(BLOCK_LIMITS.diagramLabelMax),
  sub: z.string().min(1).max(BLOCK_LIMITS.diagramSubMax).optional(),
});

export type DiagramNode = z.infer<typeof diagramNodeSchema>;

const diagramStyleSchema = z.enum(["sketch", "technical"]);

export const arrowFlowPropsSchema = z.strictObject({
  caption: z.string().min(1).max(BLOCK_LIMITS.captionMax).optional(),
  styleMode: diagramStyleSchema.optional(),
  nodes: z.array(diagramNodeSchema).min(2).max(BLOCK_LIMITS.diagramNodesMax),
});

type ArrowFlowProps = z.infer<typeof arrowFlowPropsSchema>;

export function getDiagramStyleMode(
  block: BlockInstance,
): DiagramStyle | undefined {
  const parsed = diagramStyleSchema.safeParse(block.props.styleMode);
  return parsed.success ? parsed.data : undefined;
}

export function diagramNodesToPlainText(nodes: readonly DiagramNode[]): string {
  return nodes
    .map((node) => (node.sub ? `${node.label} (${node.sub})` : node.label))
    .join(" -> ");
}

export const arrowFlowBlock = defineBlock<ArrowFlowProps>({
  type: "arrow_flow",
  label: "Arrow flow",
  category: "visual",
  validateProps: zodGuard(arrowFlowPropsSchema),
  editor: (args) => (
    <DiagramEditor {...args} schema={arrowFlowPropsSchema} minNodes={2} />
  ),
  render: ({ block }) => {
    const { nodes, caption } = block.props;
    const control = <DiagramModeToggle />;
    return (
      <DiagramModeSlot
        sketch={
          <SketchDiagram
            nodes={nodes}
            caption={caption}
            styleMode="sketch"
            control={control}
          />
        }
        technical={
          <SketchDiagram
            nodes={nodes}
            caption={caption}
            styleMode="technical"
            control={control}
          />
        }
      />
    );
  },
  ai: {
    description:
      "Boxes-and-arrows flow of 2 to 12 steps, each with a short label and an optional sub label. Readers switch between sketch and technical styles.",
    whenToUse:
      "Show an ordered pipeline or process where each step feeds the next. Keep labels short and use sub for a few words of detail.",
    whenNotToUse:
      "Do not use for a single step, for unordered annotations (use sketch), or for long prose.",
    propSchema: toPropSchema(arrowFlowPropsSchema),
    examples: [
      {
        description: "RAG pipeline flow",
        block: {
          id: "blk_01",
          type: "arrow_flow",
          props: {
            caption: "RAG Pipeline",
            styleMode: "sketch",
            nodes: [
              { label: "Your Query" },
              { label: "Embed Text" },
              { label: "Vector DB" },
              { label: "Grounded Answer" },
            ],
          },
        },
      },
    ],
    allowedInAi: true,
  },
  toPlainText: (block) =>
    [block.props.caption, diagramNodesToPlainText(block.props.nodes)]
      .filter(Boolean)
      .join("\n"),
});
