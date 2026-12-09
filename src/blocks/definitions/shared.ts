import { z } from "zod";

export function zodGuard<T>(schema: z.ZodType<T>) {
  return (value: unknown): value is T => schema.safeParse(value).success;
}

export function toPropSchema(schema: z.ZodType): Record<string, unknown> {
  return z.toJSONSchema(schema);
}
