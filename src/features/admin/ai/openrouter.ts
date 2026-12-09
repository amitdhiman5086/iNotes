import { z } from "zod";
import {
  AI_FORMAT_LIMITS,
  OPENROUTER_CHAT_COMPLETIONS_URL,
} from "@/config/constants";
import type { AiChatMessage } from "@/features/admin/ai/prompt";

export type OpenRouterConfig = { apiKey: string; model: string };

export type ChatCompletionResult =
  | { ok: true; content: unknown }
  | { ok: false; error: "upstreamFailed" | "upstreamTimeout" };

const completionSchema = z.object({
  choices: z
    .array(z.object({ message: z.object({ content: z.unknown() }) }))
    .min(1),
});

export function getOpenRouterConfig(
  env: Record<string, string | undefined> = process.env,
): OpenRouterConfig | null {
  const apiKey = env.OPENROUTER_API_KEY?.trim();
  const model = env.OPENROUTER_MODEL?.trim();
  return apiKey && model ? { apiKey, model } : null;
}

export async function requestChatCompletion(
  config: OpenRouterConfig,
  messages: readonly AiChatMessage[],
): Promise<ChatCompletionResult> {
  try {
    const response = await fetch(OPENROUTER_CHAT_COMPLETIONS_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: config.model,
        messages,
        response_format: { type: "json_object" },
        temperature: 0.2,
      }),
      signal: AbortSignal.timeout(AI_FORMAT_LIMITS.timeoutMs),
    });
    if (!response.ok) return { ok: false, error: "upstreamFailed" };

    const parsed = completionSchema.safeParse(await response.json());
    if (!parsed.success) return { ok: false, error: "upstreamFailed" };
    return { ok: true, content: parsed.data.choices[0].message.content };
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return {
      ok: false,
      error: timedOut ? "upstreamTimeout" : "upstreamFailed",
    };
  }
}
