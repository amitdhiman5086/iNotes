import { z } from "zod";
import { BLOCK_LIMITS, BLOCK_NESTING } from "@/config/constants";
import type { BlockInstance } from "@/blocks/types";

export const blockMetaSchema = z.looseObject({
  author: z.enum(["human", "ai"]).optional(),
  collapsed: z.boolean().optional(),
  tags: z.array(z.string()).optional(),
});

export const blockWriteMetaSchema = z.strictObject({
  author: z.enum(["human", "ai"]).optional(),
  collapsed: z.boolean().optional(),
  tags: z
    .array(z.string().min(1).max(BLOCK_LIMITS.metaTagMax))
    .max(BLOCK_LIMITS.metaTagsMax)
    .optional(),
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

function createWriteInstanceSchema(depth: number): z.ZodType<BlockInstance> {
  const shape = {
    id: z.string().min(1).max(BLOCK_LIMITS.idMax),
    type: z.string().min(1),
    props: z.record(z.string(), z.unknown()),
    meta: blockWriteMetaSchema.optional(),
  };
  if (depth >= BLOCK_NESTING.maxDepth) return z.strictObject(shape);
  return z.strictObject({
    ...shape,
    children: z
      .array(createWriteInstanceSchema(depth + 1))
      .max(BLOCK_NESTING.childrenMax)
      .optional(),
  });
}

export const blockWriteInstanceSchema = createWriteInstanceSchema(1);

export const blocksWriteSchema = z.array(blockWriteInstanceSchema);
