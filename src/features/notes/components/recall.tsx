"use client";

import {
  createContext,
  useContext,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { useTranslations } from "next-intl";
import { Switch } from "@/components/ui/switch";
import { RECALL_STORAGE_KEY } from "@/config/constants";

type RecallStatus = "statusOn" | "statusOff" | "statusRevealed";

interface RecallContextValue {
  enabled: boolean;
  generation: number;
  setEnabled: (enabled: boolean) => void;
  announceReveal: () => void;
  revealLabel: string;
}

const RecallContext = createContext<RecallContextValue>({
  enabled: false,
  generation: 0,
  setEnabled: () => {},
  announceReveal: () => {},
  revealLabel: "",
});

const listeners = new Set<() => void>();
let memoryValue = false;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function readStored(): boolean {
  try {
    const stored = sessionStorage.getItem(RECALL_STORAGE_KEY);
    if (stored !== null) return stored === "1";
  } catch {
    // Storage can be blocked; fall back to the in-memory value.
  }
  return memoryValue;
}

function writeStored(enabled: boolean) {
  memoryValue = enabled;
  try {
    sessionStorage.setItem(RECALL_STORAGE_KEY, enabled ? "1" : "0");
  } catch {
    // Storage can be blocked; the in-memory value still applies.
  }
  listeners.forEach((listener) => listener());
}

export function RecallProvider({ children }: { children: ReactNode }) {
  const t = useTranslations("Recall");
  const enabled = useSyncExternalStore(subscribe, readStored, () => false);
  const [generation, setGeneration] = useState(0);
  const [announcement, setAnnouncement] = useState<{
    key: RecallStatus;
    seq: number;
  } | null>(null);

  function announce(key: RecallStatus) {
    setAnnouncement((prev) => ({ key, seq: (prev?.seq ?? 0) + 1 }));
  }

  function setEnabled(next: boolean) {
    writeStored(next);
    setGeneration((value) => value + 1);
    announce(next ? "statusOn" : "statusOff");
  }

  function announceReveal() {
    announce("statusRevealed");
  }

  return (
    <RecallContext.Provider
      value={{
        enabled,
        generation,
        setEnabled,
        announceReveal,
        revealLabel: t("revealLine"),
      }}
    >
      {children}
      <span role="status" aria-live="polite" className="sr-only">
        {announcement ? (
          <span key={announcement.seq}>{t(announcement.key)}</span>
        ) : null}
      </span>
    </RecallContext.Provider>
  );
}

export function useRecall() {
  return useContext(RecallContext);
}

export function RecallSwitch() {
  const t = useTranslations("Recall");
  const { enabled, setEnabled } = useRecall();
  return (
    <label className="flex shrink-0 items-center gap-2 text-sm font-medium text-foreground">
      {t("label")}
      <Switch checked={enabled} onCheckedChange={setEnabled} />
    </label>
  );
}

export function RecallMark({ children }: { children: ReactNode }) {
  const { enabled, generation, announceReveal, revealLabel } = useRecall();
  const [revealedGeneration, setRevealedGeneration] = useState<number | null>(
    null,
  );
  const hidden = enabled && revealedGeneration !== generation;

  function reveal() {
    setRevealedGeneration(generation);
    announceReveal();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      reveal();
    }
  }

  return (
    <mark
      role={hidden ? "button" : undefined}
      tabIndex={enabled ? (hidden ? 0 : -1) : undefined}
      aria-label={hidden ? revealLabel : undefined}
      onClick={hidden ? reveal : undefined}
      onKeyDown={hidden ? handleKeyDown : undefined}
      className={`rounded bg-accent px-1.5 py-0.5 font-semibold text-accent-foreground transition-[filter] duration-(--dur-fast) ease-(--ease-out) ${
        hidden ? "cursor-pointer select-none blur-[5px]" : ""
      }`}
    >
      {children}
    </mark>
  );
}
