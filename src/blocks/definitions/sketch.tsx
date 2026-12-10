import { z } from "zod";
import { DiagramEditor } from "@/blocks/editors/diagram-editor";
import { defineBlock } from "@/blocks/types";
import { toPropSchema, zodGuard } from "@/blocks/definitions/shared";
import {
  diagramNodeSchema,
  diagramNodesToPlainText,
} from "@/blocks/definitions/arrow-flow";
import { BLOCK_LIMITS } from "@/config/constants";
import {
  DiagramModeSlot,
  DiagramModeToggle,
} from "@/features/notes/components/note-reader-controls";
import { SketchDiagram } from "@/features/notes/components/sketch-diagram";

export const sketchPropsSchema = z.strictObject({
  caption: z.string().min(1).max(BLOCK_LIMITS.captionMax).optional(),
  styleMode: z.enum(["sketch", "technical"]).optional(),
  nodes: z.array(diagramNodeSchema).min(1).max(BLOCK_LIMITS.diagramNodesMax),
});

type SketchProps = z.infer<typeof sketchPropsSchema>;

export const sketchBlock = defineBlock<SketchProps>({
  type: "sketch",
  label: "Sketch",
  category: "visual",
  validateProps: zodGuard(sketchPropsSchema),
  editor: (args) => (
    <DiagramEditor {...args} schema={sketchPropsSchema} minNodes={1} />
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
            connected={false}
            control={control}
          />
        }
        technical={
          <SketchDiagram
            nodes={nodes}
            caption={caption}
            styleMode="technical"
            connected={false}
            control={control}
          />
        }
      />
    );
  },
  ai: {
    description:
      "Annotated box layout of 1 to 12 labelled boxes without arrows, each with an optional sub label. Readers switch between sketch and technical styles.",
    whenToUse:
      "Lay out related parts of a system or idea that do not follow one order, such as layers, components, or categories.",
    whenNotToUse:
      "Do not use for ordered steps (use arrow_flow). Do not send raw SVG or path data.",
    propSchema: toPropSchema(sketchPropsSchema),
    examples: [
      {
        description: "Cache layers as boxes",
        block: {
          id: "blk_sketch_example",
          type: "sketch",
          props: {
            caption: "Cache layers",
            nodes: [
              { label: "Browser", sub: "per user" },
              { label: "CDN", sub: "per region" },
              { label: "Origin" },
            ],
          },
        },
      },
    ],
    allowedInAi: true,
  },
  toPlainText: (block) =>
    [
      block.props.caption,
      block.props.nodes
        .map((node) => diagramNodesToPlainText([node]))
        .join(", "),
    ]
      .filter(Boolean)
      .join("\n"),
});
