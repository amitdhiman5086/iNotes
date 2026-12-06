import { createHash, timingSafeEqual } from "node:crypto";

function sha256Digest(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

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
  if (!bearerToken || !expectedToken) {
    return false;
  }
  const actual = bearerToken.trim();
  const expected = expectedToken.trim();
  if (!actual || !expected) {
    return false;
  }
  return timingSafeEqual(sha256Digest(actual), sha256Digest(expected));
}
