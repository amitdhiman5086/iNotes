import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { CopyCodeButton } from "@/blocks/components/copy-code-button";
import { CodeEditor } from "@/blocks/editors/code-editor";
import { defineBlock } from "@/blocks/types";
import { toPropSchema, zodGuard } from "@/blocks/definitions/shared";
import { BLOCK_LIMITS } from "@/config/constants";

export const codePropsSchema = z.strictObject({
  code: z.string().min(1).max(BLOCK_LIMITS.codeMax),
  language: z
    .string()
    .regex(/^[a-z0-9+#.-]+$/)
    .max(BLOCK_LIMITS.languageMax)
    .optional(),
  filename: z.string().min(1).max(BLOCK_LIMITS.filenameMax).optional(),
});

export const codeBlock = defineBlock<z.infer<typeof codePropsSchema>>({
  type: "code",
  label: "Code",
  category: "text",
  validateProps: zodGuard(codePropsSchema),
  editor: (args) => <CodeEditor {...args} schema={codePropsSchema} />,
  render: ({ block }) => {
    const { code, language, filename } = block.props;
    const badge = filename ?? language;
    return (
      <figure className="overflow-hidden rounded-lg border border-border bg-secondary">
        <div className="flex min-h-9 items-center justify-between gap-2 border-b border-border px-3 py-1">
          {badge ? (
            <Badge variant="outline" className="font-mono">
              {badge}
            </Badge>
          ) : (
            <span />
          )}
          <CopyCodeButton code={code} />
        </div>
        <pre className="overflow-x-auto p-3 font-mono text-sm leading-relaxed text-foreground">
          <code>{code}</code>
        </pre>
      </figure>
    );
  },
  ai: {
    description:
      "Preformatted code or command text with an optional lowercase language id and filename. Shown with a copy button.",
    whenToUse:
      "Show code, commands, or config the reader may copy. Keep the author's code exactly as written.",
    whenNotToUse:
      "Do not use for inline code inside a sentence. Use a code emphasis span in a paragraph instead.",
    propSchema: toPropSchema(codePropsSchema),
    examples: [
      {
        description: "Shell command",
        block: {
          id: "blk_code_example",
          type: "code",
          props: { code: "dig example.com +short", language: "bash" },
        },
      },
    ],
    allowedInAi: true,
  },
  toPlainText: (block) => block.props.code,
});
