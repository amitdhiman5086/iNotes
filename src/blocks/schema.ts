import { z } from "zod";
import type { BlockInstance } from "@/blocks/types";

export const blockMetaSchema = z.looseObject({
  author: z.enum(["human", "ai"]).optional(),
  collapsed: z.boolean().optional(),
  tags: z.array(z.string()).optional(),
});

export const blockInstanceSchema: z.ZodType<BlockInstance> = z.strictObject({
  id: z.string().min(1),
  type: z.string().min(1),
  props: z.record(z.string(), z.unknown()),
  get children() {
    return z.array(blockInstanceSchema).optional();
  },
  meta: blockMetaSchema.optional(),
});

export const blocksSchema = z.array(blockInstanceSchema);

export function parseStoredBlocks(value: unknown): BlockInstance[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((element) => {
    const parsed = blockInstanceSchema.safeParse(element);
    return parsed.success ? [parsed.data] : [];
  });
}
