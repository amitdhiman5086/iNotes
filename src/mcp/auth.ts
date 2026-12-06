import { verifyTimingSafeSecret } from "@/lib/timing-safe";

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
