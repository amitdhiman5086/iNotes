import { z } from "zod";
import { ImageEditor } from "@/blocks/editors/image-editor";
import { defineBlock } from "@/blocks/types";
import { toPropSchema, zodGuard } from "@/blocks/definitions/shared";
import { BLOCK_LIMITS } from "@/config/constants";
import { getNoteImagePublicUrl } from "@/lib/supabase/storage";

export const imagePropsSchema = z
  .strictObject({
    storagePath: z
      .string()
      .regex(/^[\w-]+\/[\w-]+\/[\w-][\w.-]*$/)
      .optional(),
    url: z.url({ protocol: /^https$/ }).optional(),
    alt: z.string().min(1).max(BLOCK_LIMITS.altMax),
    caption: z.string().min(1).max(BLOCK_LIMITS.captionMax).optional(),
  })
  .refine(
    (props) => (props.storagePath === undefined) !== (props.url === undefined),
  );

type ImageProps = z.infer<typeof imagePropsSchema>;

function resolveImageSrc({ storagePath, url }: ImageProps): string | null {
  if (url) {
    return url;
  }
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (storagePath && baseUrl) {
    return getNoteImagePublicUrl(storagePath, baseUrl);
  }
  return null;
}

export const imageBlock = defineBlock<ImageProps>({
  type: "image",
  label: "Image",
  category: "media",
  validateProps: zodGuard(imagePropsSchema),
  editor: (args) => <ImageEditor {...args} schema={imagePropsSchema} />,
  render: ({ block }) => {
    const src = resolveImageSrc(block.props);
    if (!src) {
      return null;
    }
    const { alt, caption } = block.props;
    return (
      <figure className="space-y-2">
        <div className="aspect-video overflow-hidden rounded-lg border border-border bg-secondary">
          {/* eslint-disable-next-line @next/next/no-img-element -- arbitrary https hosts and unknown dimensions */}
          <img
            src={src}
            alt={alt}
            loading="lazy"
            decoding="async"
            className="size-full object-contain"
          />
        </div>
        {caption ? (
          <figcaption className="text-sm text-muted-foreground">
            {caption}
          </figcaption>
        ) : null}
      </figure>
    );
  },
  ai: {
    description:
      "Image from a storage path in the note-images bucket or from an https URL, with required alt text and an optional caption.",
    whenToUse:
      "Show a diagram, screenshot, or photo the author supplied. Set exactly one of storagePath or url. Write alt text that describes the image.",
    whenNotToUse:
      "Do not invent URLs or storage paths. Use only a path or URL the author gave. Do not use for decoration.",
    propSchema: toPropSchema(imagePropsSchema),
    examples: [
      {
        description: "Image from storage with a caption",
        block: {
          id: "blk_image_example",
          type: "image",
          props: {
            storagePath: "owner-id/note-id/dns-flow.png",
            alt: "Resolver querying root, TLD, and authoritative servers",
            caption: "DNS lookup path",
          },
        },
      },
    ],
    allowedInAi: true,
  },
  toPlainText: (block) =>
    [block.props.alt, block.props.caption].filter(Boolean).join("\n"),
});
