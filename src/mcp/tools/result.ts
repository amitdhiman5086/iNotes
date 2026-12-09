import type { CallToolResult } from "@modelcontextprotocol/server";
import type { AdminActionError } from "@/features/admin/action-result";

export type McpToolError = AdminActionError | "unavailable" | "conflict";

export function toolOk(data: unknown): CallToolResult {
  return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
}

export function toolError(code: McpToolError): CallToolResult {
  return { isError: true, content: [{ type: "text", text: code }] };
}
