import { z } from "zod";
import { ColumnsEditor } from "@/blocks/editors/columns-editor";
import { defineBlock } from "@/blocks/types";
import { toPropSchema, zodGuard } from "@/blocks/definitions/shared";

export const columnsPropsSchema = z.strictObject({
  count: z.union([z.literal(2), z.literal(3)]),
});

type ColumnsProps = z.infer<typeof columnsPropsSchema>;

export const columnsBlock = defineBlock<ColumnsProps>({
  type: "columns",
  label: "Columns",
  category: "visual",
  supportsChildren: true,
  validateProps: zodGuard(columnsPropsSchema),
  editor: (args) => <ColumnsEditor {...args} schema={columnsPropsSchema} />,
  render: ({ block, children }) => (
    <div
      className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${
        block.props.count === 3 ? "lg:grid-cols-3" : ""
      }`}
    >
      {children}
    </div>
  ),
  ai: {
    description:
      "Side-by-side layout of 2 or 3 columns per row. Each child block is one cell; cells stack on narrow screens in source order. Children are leaf blocks only.",
    whenToUse:
      "Place short related blocks next to each other, such as a before and after pair or two parallel lists. Set count to 2 or 3 and add one leaf child per cell.",
    whenNotToUse:
      "Do not use for ordinary single-column text. Do not put columns or toggle blocks inside it, and do not leave children empty.",
    propSchema: toPropSchema(columnsPropsSchema),
    examples: [
      {
        description: "Two columns with a paragraph each",
        block: {
          id: "blk_columns_example",
          type: "columns",
          props: { count: 2 },
          children: [
            {
              id: "blk_columns_example_left",
              type: "paragraph",
              props: { text: [{ text: "Recursive resolvers cache answers." }] },
            },
            {
              id: "blk_columns_example_right",
              type: "paragraph",
              props: { text: [{ text: "Authoritative servers hold the records." }] },
            },
          ],
        },
      },
    ],
    allowedInAi: true,
  },
  toPlainText: () => "",
});
