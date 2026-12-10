import { blocksSchema, type BlockInstance } from "@/blocks";
import type { AiFormatErrorCode } from "@/config/constants";
import { parseAiMeta, type AiMetaSuggestion } from "@/features/admin/ai/meta-schema";
import type enMessages from "../../../../messages/en.json";

export type StudioMessageKey = keyof typeof enMessages.Studio;

export const AI_FORMAT_ERROR_KEYS = {
  unauthorized: "aiErrorUnauthorized",
  invalidRequest: "aiErrorInvalidRequest",
  payloadTooLarge: "aiErrorPayloadTooLarge",
  aiUnavailable: "aiErrorAiUnavailable",
  invalidModelOutput: "aiErrorInvalidModelOutput",
  upstreamFailed: "aiErrorUpstreamFailed",
  upstreamTimeout: "aiErrorUpstreamTimeout",
} as const satisfies Record<AiFormatErrorCode, StudioMessageKey>;

export type AiFormatErrorKey =
  | (typeof AI_FORMAT_ERROR_KEYS)[AiFormatErrorCode]
  | "aiErrorUnknown";

function isAiFormatErrorCode(value: unknown): value is AiFormatErrorCode {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(AI_FORMAT_ERROR_KEYS, value)
  );
}

export function mapAiFormatError(code: unknown): AiFormatErrorKey {
  return isAiFormatErrorCode(code)
    ? AI_FORMAT_ERROR_KEYS[code]
    : "aiErrorUnknown";
}

export interface AiFormatSuccess {
  ok: true;
  blocks: BlockInstance[];
  meta?: AiMetaSuggestion;
  /** Blocks the server left out because the AI broke a block rule. */
  dropped: number;
  /** Parts of a long note that failed, out of `totalParts`. */
  failedParts: number;
  totalParts: number;
  /** The owner's own text from the failed parts, for a one-click resend. */
  failedText: string;
}

export type AiFormatParseResult =
  | AiFormatSuccess
  | { ok: false; error: AiFormatErrorKey };

function count(payload: object, key: string): number {
  const value: unknown = Reflect.get(payload, key);
  return typeof value === "number" && Number.isInteger(value) && value > 0
    ? value
    : 0;
}

export function parseAiFormatResponse(payload: unknown): AiFormatParseResult {
  if (typeof payload !== "object" || payload === null) {
    return { ok: false, error: "aiErrorUnknown" };
  }
  const blocks = blocksSchema.safeParse(Reflect.get(payload, "blocks"));
  if (blocks.success) {
    const meta = parseAiMeta(Reflect.get(payload, "meta"));
    const failedParts = count(payload, "failedParts");
    return {
      ok: true,
      blocks: blocks.data,
      ...(meta ? { meta } : {}),
      dropped: count(payload, "dropped"),
      failedParts,
      totalParts: Math.max(count(payload, "totalParts"), failedParts, 1),
      failedText: (() => {
        const text: unknown = Reflect.get(payload, "failedText");
        return failedParts > 0 && typeof text === "string" ? text : "";
      })(),
    };
  }
  return { ok: false, error: mapAiFormatError(Reflect.get(payload, "error")) };
}
