import { vi } from "vitest";
import { blockRegistry, type BlockRegistry } from "@/blocks";
import { createInotesMcpHandler } from "@/mcp";
import { createStubClient, type StubResponse } from "./supabase-fetch-stub";

export const OWNER = "11111111-1111-4111-8111-111111111111";
export const NOTE_ID = "22222222-2222-4222-8222-222222222222";
export const FOLDER_ID = "33333333-3333-4333-8333-333333333333";
export const TOKEN = "test-mcp-token";

interface ToolResult {
  isError?: boolean;
  content: { type: string; text: string }[];
}

async function readRpc(response: Response) {
  const raw = await response.text();
  const payload = raw.startsWith("{")
    ? raw
    : (raw.split("\n").find((line) => line.startsWith("data:")) ?? "").slice(5);
  return JSON.parse(payload);
}

export function createToolHarness(
  options: {
    responses?: StubResponse[];
    owner?: boolean;
    registry?: BlockRegistry;
  } = {}
) {
  vi.stubEnv("MCP_API_TOKEN", TOKEN);
  const stub = createStubClient(options.responses ?? []);
  const revalidate = vi.fn();
  const handler = createInotesMcpHandler({
    registry: options.registry ?? blockRegistry,
    getSupabaseClient: async () => stub.client,
    getOwnerContext: async () =>
      options.owner === false
        ? null
        : { client: stub.client, ownerId: OWNER },
    revalidate,
  });

  async function rpc(method: string, params: unknown) {
    const response = await handler(
      new Request("http://localhost/api/mcp", {
        method: "POST",
        headers: {
          accept: "application/json, text/event-stream",
          "content-type": "application/json",
          authorization: `Bearer ${TOKEN}`,
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      })
    );
    return readRpc(response);
  }

  async function callTool(name: string, args: unknown): Promise<ToolResult> {
    const body = await rpc("tools/call", { name, arguments: args });
    if (body.error) {
      return { isError: true, content: [{ type: "text", text: "protocol" }] };
    }
    return body.result;
  }

  return { ...stub, revalidate, rpc, callTool };
}

export function resultText(result: ToolResult): string {
  return result.content[0]?.text ?? "";
}

export function resultJson(result: ToolResult): unknown {
  return JSON.parse(resultText(result));
}
