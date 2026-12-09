import { z } from "zod";
import { ParagraphEditor } from "@/blocks/editors/paragraph-editor";
import { defineBlock } from "@/blocks/types";
import { toPropSchema, zodGuard } from "@/blocks/definitions/shared";
import {
  RichText,
  richTextSchema,
  richTextToPlainText,
} from "@/blocks/definitions/rich-text";

export const paragraphPropsSchema = z.strictObject({ text: richTextSchema });

export const paragraphBlock = defineBlock<z.infer<typeof paragraphPropsSchema>>(
  {
    type: "paragraph",
    label: "Paragraph",
    category: "text",
    validateProps: zodGuard(paragraphPropsSchema),
    editor: (args) => <ParagraphEditor {...args} schema={paragraphPropsSchema} />,
    render: ({ block }) => (
      <p className="max-w-[68ch] text-base leading-relaxed text-foreground">
        <RichText spans={block.props.text} />
      </p>
    ),
    ai: {
      description:
        "Body text made of spans. Each span has text and an optional emphasis: bold, italic, highlight or code.",
      whenToUse:
        "Write explanations in the author's own words. Keep their wording and fix only clear typos. Use highlight for the one phrase to remember.",
      whenNotToUse:
        "Do not put Markdown tokens in span text. Use emphasis instead. Use a list block for steps or enumerations.",
      propSchema: toPropSchema(paragraphPropsSchema),
      examples: [
        {
          description: "Paragraph with a highlighted phrase",
          block: {
            id: "blk_paragraph_example",
            type: "paragraph",
            props: {
              text: [
                { text: "A resolver asks the " },
                { text: "root server", emphasis: "highlight" },
                { text: " first." },
              ],
            },
          },
        },
      ],
      allowedInAi: true,
    },
    toPlainText: (block) => richTextToPlainText(block.props.text),
  },
);
