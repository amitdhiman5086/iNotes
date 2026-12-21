"use client";

import { useMemo, useSyncExternalStore } from "react";
import { OPENED_STORAGE_KEY, parseOpened } from "@/features/notes/opened";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(OPENED_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function useOpenedSlugs(): string[] {
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  return useMemo(() => parseOpened(raw), [raw]);
}

export function writeOpenedSlugs(opened: readonly string[]) {
  try {
    window.localStorage.setItem(OPENED_STORAGE_KEY, JSON.stringify(opened));
  } catch {
    // Storage can be blocked; the Continue strip simply stays hidden.
  }
}

export function readOpenedSlugs(): string[] {
  return parseOpened(readRaw());
}
