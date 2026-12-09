import { ChevronRight } from "lucide-react";
import { z } from "zod";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ToggleEditor } from "@/blocks/editors/toggle-editor";
import { defineBlock } from "@/blocks/types";
import { toPropSchema, zodGuard } from "@/blocks/definitions/shared";
import { BLOCK_LIMITS } from "@/config/constants";
import { INOTES_THEME, getMotionStyle } from "@/config/theme";

export const togglePropsSchema = z.strictObject({
  summary: z.string().min(1).max(BLOCK_LIMITS.titleMax),
});

type ToggleProps = z.infer<typeof togglePropsSchema>;

export const toggleBlock = defineBlock<ToggleProps>({
  type: "toggle",
  label: "Toggle",
  category: "text",
  supportsChildren: true,
  validateProps: zodGuard(togglePropsSchema),
  editor: (args) => <ToggleEditor {...args} schema={togglePropsSchema} />,
  render: ({ block, children }) => (
    <Collapsible className="rounded-lg border border-border bg-card">
      <CollapsibleTrigger className="group/trigger flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left font-hand text-lg font-bold text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
        <ChevronRight
          className="size-4 shrink-0 transition-transform group-data-[panel-open]/trigger:rotate-90 motion-reduce:transition-none"
          style={getMotionStyle(INOTES_THEME.motion.normalMs)}
          strokeWidth={1.75}
          aria-hidden="true"
        />
        {block.props.summary}
      </CollapsibleTrigger>
      <CollapsibleContent
        keepMounted
        style={getMotionStyle(INOTES_THEME.motion.normalMs)}
        className="h-(--collapsible-panel-height) overflow-hidden transition-[height] data-[ending-style]:h-0 data-[starting-style]:h-0 motion-reduce:transition-none"
      >
        <div className="space-y-4 px-3 pb-3 pt-1">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  ),
  ai: {
    description:
      "Collapsible section with a short summary line. Its children stay hidden until the reader opens it. Children are leaf blocks only.",
    whenToUse:
      "Tuck away optional detail, a longer worked example or an aside the reader can skip. Put leaf blocks (paragraph, list, code, callout, image, diagram) in children.",
    whenNotToUse:
      "Do not hide the main explanation. Do not put a toggle or columns block inside it, and do not leave children empty.",
    propSchema: toPropSchema(togglePropsSchema),
    examples: [
      {
        description: "Toggle holding one paragraph",
        block: {
          id: "blk_toggle_example",
          type: "toggle",
          props: { summary: "Why caching matters here" },
          children: [
            {
              id: "blk_toggle_example_body",
              type: "paragraph",
              props: {
                text: [{ text: "Cached answers skip the full lookup chain." }],
              },
            },
          ],
        },
      },
    ],
    allowedInAi: true,
  },
  toPlainText: (block) => block.props.summary,
});
