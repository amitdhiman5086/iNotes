import { NextResponse } from "next/server";
import { z } from "zod";
import { blockRegistry, type BlockRegistry } from "@/blocks";
import {
  AI_FORMAT_ERRORS,
  AI_FORMAT_LIMITS,
  NOTE_LIMITS,
  type AiFormatErrorCode,
} from "@/config/constants";
import {
  getOpenRouterConfig,
  requestChatCompletion,
} from "@/features/admin/ai/openrouter";
import { parseModelBlocks } from "@/features/admin/ai/parse";
import { buildAiFormatMessages } from "@/features/admin/ai/prompt";
import { getOwnerSession } from "@/lib/supabase/server";

const requestSchema = z.strictObject({
  rawNotes: z.string().min(1).max(NOTE_LIMITS.rawNotesMax),
  title: z.string().max(NOTE_LIMITS.titleMax).optional(),
  blockTypes: z
    .array(z.string())
    .min(1)
    .max(AI_FORMAT_LIMITS.blockTypesMax)
    .refine((types) => new Set(types).size === types.length)
    .optional(),
});

function fail(error: AiFormatErrorCode) {
  return NextResponse.json({ error }, { status: AI_FORMAT_ERRORS[error] });
}

async function readBoundedText(
  request: Request,
  maxBytes: number,
): Promise<string | null> {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let received = 0;
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    received += value.byteLength;
    if (received > maxBytes) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
  return text + decoder.decode();
}

export async function handleAiFormat(
  request: Request,
  registry: BlockRegistry = blockRegistry,
): Promise<NextResponse> {
  const session = await getOwnerSession();
  if (!session) return fail("unauthorized");

  const config = getOpenRouterConfig();
  if (!config) return fail("aiUnavailable");

  const mediaType = (request.headers.get("content-type") ?? "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  if (mediaType !== "application/json") return fail("invalidRequest");
  const declaredLength = Number(request.headers.get("content-length"));
  if (declaredLength > AI_FORMAT_LIMITS.bodyMaxBytes) {
    return fail("payloadTooLarge");
  }
  const text = await readBoundedText(request, AI_FORMAT_LIMITS.bodyMaxBytes);
  if (text === null) return fail("payloadTooLarge");

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return fail("invalidRequest");
  }
  const parsed = requestSchema.safeParse(json);
  if (!parsed.success) return fail("invalidRequest");

  const catalog = registry.getAiBlockCatalog();
  const { blockTypes } = parsed.data;
  if (blockTypes) {
    const known = new Set(catalog.map((entry) => entry.type));
    if (!blockTypes.every((type) => known.has(type))) {
      return fail("invalidRequest");
    }
  }

  const completion = await requestChatCompletion(
    config,
    buildAiFormatMessages(parsed.data, catalog),
  );
  if (!completion.ok) return fail(completion.error);

  const result = parseModelBlocks(completion.content, registry, blockTypes);
  if (!result.ok) return fail("invalidModelOutput");

  return NextResponse.json({ blocks: result.blocks });
}
