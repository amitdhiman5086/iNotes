import { z } from "zod";
import { FlashcardFlip } from "@/blocks/components/flashcard-flip";
import { FlashcardEditor } from "@/blocks/editors/flashcard-editor";
import { defineBlock } from "@/blocks/types";
import { toPropSchema, zodGuard } from "@/blocks/definitions/shared";
import {
  RichText,
  richTextSchema,
  richTextToPlainText,
} from "@/blocks/definitions/rich-text";

export const flashcardPropsSchema = z.strictObject({
  front: richTextSchema,
  back: richTextSchema,
});

type FlashcardProps = z.infer<typeof flashcardPropsSchema>;

export const flashcardBlock = defineBlock<FlashcardProps>({
  type: "flashcard",
  label: "Flashcard",
  category: "study",
  validateProps: zodGuard(flashcardPropsSchema),
  editor: (args) => <FlashcardEditor {...args} schema={flashcardPropsSchema} />,
  render: ({ block }) => (
    <FlashcardFlip
      front={<RichText spans={block.props.front} />}
      back={<RichText spans={block.props.back} />}
    />
  ),
  ai: {
    description:
      "Study card with a front (question) and a back (answer), both span text. The reader flips it with a button or the keyboard.",
    whenToUse:
      "Only when the author's notes already hold an explicit question and answer pair worth recalling. Copy their wording and fix only clear typos.",
    whenNotToUse:
      "Do not invent questions from plain explanations. Do not use for ordinary body text or callouts.",
    propSchema: toPropSchema(flashcardPropsSchema),
    examples: [
      {
        description: "Question and answer card",
        block: {
          id: "blk_flashcard_example",
          type: "flashcard",
          props: {
            front: [{ text: "Which server does a resolver ask first?" }],
            back: [{ text: "A root server", emphasis: "highlight" }],
          },
        },
      },
    ],
    allowedInAi: true,
  },
  toPlainText: (block) =>
    [
      richTextToPlainText(block.props.front),
      richTextToPlainText(block.props.back),
    ].join("\n"),
});
