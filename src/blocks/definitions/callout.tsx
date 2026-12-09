import { useTranslations } from "next-intl";
import { Info, Lightbulb, ShieldCheck, TriangleAlert } from "lucide-react";
import { z } from "zod";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { CalloutEditor } from "@/blocks/editors/callout-editor";
import { defineBlock } from "@/blocks/types";
import { toPropSchema, zodGuard } from "@/blocks/definitions/shared";
import {
  RichText,
  richTextSchema,
  richTextToPlainText,
} from "@/blocks/definitions/rich-text";
import { BLOCK_LIMITS } from "@/config/constants";

const CALLOUT_VARIANTS = ["example", "factcheck", "tip", "warning"] as const;

export const calloutPropsSchema = z.strictObject({
  variant: z.enum(CALLOUT_VARIANTS),
  title: z.string().min(1).max(BLOCK_LIMITS.titleMax).optional(),
  text: richTextSchema,
});

type CalloutProps = z.infer<typeof calloutPropsSchema>;

const CALLOUT_STYLES = {
  example: {
    Icon: Lightbulb,
    headingKey: "calloutExampleHeading",
    className: "border-inotes-example-border bg-inotes-example-bg",
    titleClassName: "",
  },
  factcheck: {
    Icon: ShieldCheck,
    headingKey: "calloutFactcheckHeading",
    className: "border-inotes-fact-border bg-inotes-fact-bg",
    titleClassName: "text-inotes-secondary-ink",
  },
  tip: {
    Icon: Info,
    headingKey: "calloutTipHeading",
    className: "border-border bg-muted",
    titleClassName: "",
  },
  warning: {
    Icon: TriangleAlert,
    headingKey: "calloutWarningHeading",
    className: "border-destructive/40 bg-destructive/5",
    titleClassName: "text-destructive",
  },
} as const;

function CalloutView({ props }: { props: CalloutProps }) {
  const t = useTranslations("Blocks");
  const { Icon, className, titleClassName } = CALLOUT_STYLES[props.variant];
  return (
    <Alert role="note" className={className}>
      <Icon strokeWidth={1.75} aria-hidden="true" />
      <AlertTitle
        className={`font-hand text-lg font-bold text-foreground ${titleClassName}`}
      >
        {props.title ?? t(CALLOUT_STYLES[props.variant].headingKey)}
      </AlertTitle>
      <AlertDescription className="text-base leading-relaxed text-foreground">
        <RichText spans={props.text} />
      </AlertDescription>
    </Alert>
  );
}

export const calloutBlock = defineBlock<CalloutProps>({
  type: "callout",
  label: "Callout",
  category: "callout",
  validateProps: zodGuard(calloutPropsSchema),
  editor: (args) => <CalloutEditor {...args} schema={calloutPropsSchema} />,
  render: ({ block }) => <CalloutView props={block.props} />,
  ai: {
    description:
      "Highlighted box with a variant (example, factcheck, tip, warning), an optional title and span text.",
    whenToUse:
      "Set apart a worked example, a fact to verify, a tip, or a warning. Keep the author's wording and fix only clear typos. Omit title to use the default heading.",
    whenNotToUse:
      "Do not use for ordinary body text. Do not stack several callouts in a row.",
    propSchema: toPropSchema(calloutPropsSchema),
    examples: [
      {
        description: "Worked example callout",
        block: {
          id: "blk_callout_example",
          type: "callout",
          props: {
            variant: "example",
            text: [{ text: "Typing a URL triggers one DNS lookup." }],
          },
        },
      },
    ],
    allowedInAi: true,
  },
  toPlainText: (block) =>
    [block.props.title, richTextToPlainText(block.props.text)]
      .filter(Boolean)
      .join("\n"),
});
