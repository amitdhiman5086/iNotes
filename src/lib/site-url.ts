import { DEFAULT_APP_URL } from "@/config/constants";

function normalizeOrigin(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return null;
  }
  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    return new URL(withScheme).origin;
  } catch {
    return null;
  }
}

export function resolveAppOrigin(): string {
  const publicUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (publicUrl) {
    const origin = normalizeOrigin(publicUrl);
    if (origin) return origin;
  }

  const vercelUrl = process.env.VERCEL_URL;
  if (vercelUrl) {
    const origin = normalizeOrigin(vercelUrl);
    if (origin) return origin;
  }

  return DEFAULT_APP_URL;
}
