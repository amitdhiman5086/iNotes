import { blocksSchema, type BlockInstance } from "@/blocks";
import type { AiFormatErrorCode } from "@/config/constants";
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

export type AiFormatParseResult =
  | { ok: true; blocks: BlockInstance[] }
  | { ok: false; error: AiFormatErrorKey };

export function parseAiFormatResponse(payload: unknown): AiFormatParseResult {
  if (typeof payload !== "object" || payload === null) {
    return { ok: false, error: "aiErrorUnknown" };
  }
  const blocks = blocksSchema.safeParse(Reflect.get(payload, "blocks"));
  if (blocks.success) return { ok: true, blocks: blocks.data };
  return { ok: false, error: mapAiFormatError(Reflect.get(payload, "error")) };
}
