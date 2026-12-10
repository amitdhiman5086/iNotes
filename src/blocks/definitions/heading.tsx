import { z } from "zod";
import { HeadingEditor } from "@/blocks/editors/heading-editor";
import { defineBlock } from "@/blocks/types";
import { toPropSchema, zodGuard } from "@/blocks/definitions/shared";
import { BLOCK_LIMITS } from "@/config/constants";
import { getHeadingAnchor } from "@/features/notes/toc";

export const headingPropsSchema = z.strictObject({
  text: z.string().min(1).max(BLOCK_LIMITS.headingMax),
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
});

const HEADING_STYLES = {
  1: {
    Tag: "h2",
    className:
      "scroll-mt-16 mt-7 mb-2 font-hand text-3xl font-bold leading-snug text-primary",
  },
  2: {
    Tag: "h3",
    className: "scroll-mt-16 mt-5 mb-1 font-hand text-2xl font-bold text-foreground",
  },
  3: {
    Tag: "h4",
    className: "scroll-mt-16 mt-4 mb-1 font-hand text-xl font-bold text-foreground",
  },
} as const;

export const headingBlock = defineBlock<z.infer<typeof headingPropsSchema>>({
  type: "heading",
  label: "Heading",
  category: "text",
  validateProps: zodGuard(headingPropsSchema),
  editor: (args) => <HeadingEditor {...args} schema={headingPropsSchema} />,
  render: ({ block }) => {
    const { Tag, className } = HEADING_STYLES[block.props.level];
    return (
      <Tag id={getHeadingAnchor(block.id)} className={className}>
        {block.props.text}
      </Tag>
    );
  },
  ai: {
    description:
      "Section heading. Level 1 is a main section, level 2 a subsection, level 3 a minor label.",
    whenToUse:
      "Start a new section or subsection. Keep the author's wording and fix only clear typos.",
    whenNotToUse:
      "Do not use for emphasis inside a sentence or for the note title.",
    propSchema: toPropSchema(headingPropsSchema),
    examples: [
      {
        description: "Main section heading",
        block: {
          id: "blk_heading_example",
          type: "heading",
          props: { text: "How DNS resolution works", level: 1 },
        },
      },
    ],
    allowedInAi: true,
  },
  toPlainText: (block) => block.props.text,
});
