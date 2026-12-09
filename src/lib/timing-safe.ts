import { createHash, timingSafeEqual } from "node:crypto";

function sha256Digest(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

export function verifyTimingSafeSecret(
  candidate: string | null | undefined,
  expectedSecret: string | null | undefined
): boolean {
  if (typeof candidate !== "string" || typeof expectedSecret !== "string") {
    return false;
  }
  const actual = candidate.trim();
  const expected = expectedSecret.trim();
  if (!actual || !expected) {
    return false;
  }
  return timingSafeEqual(sha256Digest(actual), sha256Digest(expected));
}
