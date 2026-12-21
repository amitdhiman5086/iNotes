import { z } from "zod";
import { BLOCK_LIMITS } from "@/config/constants";
import { RecallMark } from "@/features/notes/components/recall";

export const spanSchema = z.strictObject({
  text: z.string().min(1).max(BLOCK_LIMITS.spanTextMax),
  emphasis: z.enum(["bold", "italic", "highlight", "code"]).optional(),
});

export const richTextSchema = z
  .array(spanSchema)
  .min(1)
  .max(BLOCK_LIMITS.spansMax);

export type RichTextSpans = z.infer<typeof richTextSchema>;

export function richTextToPlainText(spans: RichTextSpans): string {
  return spans.map((span) => span.text).join("");
}

export function RichText({ spans }: { spans: RichTextSpans }) {
  return spans.map((span, index) => {
    switch (span.emphasis) {
      case "highlight":
        return <RecallMark key={index}>{span.text}</RecallMark>;
      case "bold":
        return (
          <strong key={index} className="font-bold text-foreground">
            {span.text}
          </strong>
        );
      case "italic":
        return <em key={index}>{span.text}</em>;
      case "code":
        return (
          <code
            key={index}
            className="rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-[0.86em] text-foreground"
          >
            {span.text}
          </code>
        );
      default:
        return span.text;
    }
  });
}
