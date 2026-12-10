export const OPENED_STORAGE_KEY = "inotes:opened";
const OPENED_LIMIT = 200;

export function parseOpened(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}

export function recordOpened(opened: readonly string[], slug: string): string[] {
  return [...opened.filter((item) => item !== slug), slug].slice(-OPENED_LIMIT);
}

export function getContinueSlug(opened: readonly string[]): string | null {
  return opened[opened.length - 1] ?? null;
}

export function getOpenedShare(
  opened: readonly string[],
  slugs: readonly string[]
): number {
  if (slugs.length === 0) return 0;
  const seen = new Set(opened);
  return slugs.filter((slug) => seen.has(slug)).length / slugs.length;
}
