import { z } from "zod";
import { ListEditor } from "@/blocks/editors/list-editor";
import { defineBlock } from "@/blocks/types";
import { toPropSchema, zodGuard } from "@/blocks/definitions/shared";
import {
  RichText,
  richTextSchema,
  richTextToPlainText,
} from "@/blocks/definitions/rich-text";
import { BLOCK_LIMITS } from "@/config/constants";

export const listPropsSchema = z.strictObject({
  ordered: z.boolean(),
  items: z.array(richTextSchema).min(1).max(BLOCK_LIMITS.listItemsMax),
});

export const listBlock = defineBlock<z.infer<typeof listPropsSchema>>({
  type: "list",
  label: "List",
  category: "text",
  validateProps: zodGuard(listPropsSchema),
  editor: (args) => <ListEditor {...args} schema={listPropsSchema} />,
  render: ({ block }) => {
    const { ordered, items } = block.props;
    const Tag = ordered ? "ol" : "ul";
    return (
      <Tag
        className={`max-w-[68ch] space-y-1.5 pl-6 text-base leading-relaxed text-foreground ${
          ordered ? "list-decimal" : "list-disc"
        }`}
      >
        {items.map((item, index) => (
          <li key={index}>
            <RichText spans={item} />
          </li>
        ))}
      </Tag>
    );
  },
  ai: {
    description:
      "Ordered or unordered list. Each item is a list of spans like paragraph text.",
    whenToUse:
      "Show steps, a sequence, or short parallel points. Keep the author's wording and fix only clear typos.",
    whenNotToUse:
      "Do not use for a single idea or for long explanations. Use a paragraph instead. Do not nest lists.",
    propSchema: toPropSchema(listPropsSchema),
    examples: [
      {
        description: "Ordered steps",
        block: {
          id: "blk_list_example",
          type: "list",
          props: {
            ordered: true,
            items: [
              [{ text: "Check the cache" }],
              [{ text: "Ask the " }, { text: "resolver", emphasis: "bold" }],
            ],
          },
        },
      },
    ],
    allowedInAi: true,
  },
  toPlainText: (block) =>
    block.props.items.map((item) => richTextToPlainText(item)).join("\n"),
});
