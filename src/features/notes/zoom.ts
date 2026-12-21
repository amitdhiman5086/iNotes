export const ZOOM_MIN = 1;
export const ZOOM_MAX = 4;

export function clampScale(scale: number): number {
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, scale));
}

export function clampOffset(
  offset: number,
  scale: number,
  content: number,
  container: number,
): number {
  const limit = Math.max(0, (content * scale - container) / 2);
  return Math.min(limit, Math.max(-limit, offset));
}
