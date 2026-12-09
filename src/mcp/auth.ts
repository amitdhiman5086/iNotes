import type { AuthInfo } from "@modelcontextprotocol/server";
import { verifyTimingSafeSecret } from "@/lib/timing-safe";
import { MCP_OWNER_CLIENT_ID } from "@/mcp/types";

export function extractBearerToken(
  authorizationHeader: string | null | undefined
): string | null {
  if (!authorizationHeader) return null;
  const match = authorizationHeader.match(/^Bearer\s+(\S+)$/i);
  return match ? match[1] : null;
}

export function verifyMcpBearerToken(
  bearerToken: string | null | undefined,
  expectedToken: string | undefined
): boolean {
  return verifyTimingSafeSecret(bearerToken, expectedToken);
}

export function verifyMcpRequest(
  _request: Request,
  bearerToken?: string
): AuthInfo | undefined {
  if (!bearerToken) return undefined;
  if (!verifyMcpBearerToken(bearerToken, process.env.MCP_API_TOKEN)) {
    return undefined;
  }
  return { token: bearerToken, clientId: MCP_OWNER_CLIENT_ID, scopes: [] };
}
