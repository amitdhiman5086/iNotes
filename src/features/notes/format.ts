import { DEFAULT_LOCALE } from "@/config/constants";

export function toIsoDate(iso: string): string {
  return iso.slice(0, 10);
}

export function getCurrentTimestampMs(): number {
  return Date.now();
}

const RELATIVE_UNITS = [
  { unit: "year", seconds: 60 * 60 * 24 * 365 },
  { unit: "month", seconds: 60 * 60 * 24 * 30 },
  { unit: "week", seconds: 60 * 60 * 24 * 7 },
  { unit: "day", seconds: 60 * 60 * 24 },
  { unit: "hour", seconds: 60 * 60 },
  { unit: "minute", seconds: 60 },
] as const;

export function formatRelativeTime(
  iso: string,
  nowMs: number,
  locale: string = DEFAULT_LOCALE
): string {
  const timestamp = Date.parse(iso);
  if (Number.isNaN(timestamp)) return toIsoDate(iso);

  const diffSeconds = Math.round((timestamp - nowMs) / 1000);
  const absSeconds = Math.abs(diffSeconds);
  const formatter = new Intl.RelativeTimeFormat(locale, {
    numeric: "auto",
    style: "short",
  });

  if (absSeconds < 60) {
    return formatter.format(0, "second");
  }

  for (const { unit, seconds } of RELATIVE_UNITS) {
    if (absSeconds >= seconds) {
      return formatter.format(Math.trunc(diffSeconds / seconds), unit);
    }
  }

  return formatter.format(0, "second");
}
