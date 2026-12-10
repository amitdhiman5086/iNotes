"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroup } from "@/components/ui/toggle-group";
import { COPY_FEEDBACK_MS, getNotePath } from "@/config/constants";
import { INOTES_THEME, type DiagramStyle } from "@/config/theme";

interface DiagramModeContextValue {
  mode: DiagramStyle;
  setMode: (mode: DiagramStyle) => void;
}

const DiagramModeContext = createContext<DiagramModeContextValue>({
  mode: INOTES_THEME.diagramStyle,
  setMode: () => {},
});

export function DiagramModeProvider({
  children,
  initialMode = INOTES_THEME.diagramStyle,
}: {
  children: ReactNode;
  initialMode?: DiagramStyle;
}) {
  const [mode, setMode] = useState<DiagramStyle>(initialMode);
  return (
    <DiagramModeContext.Provider value={{ mode, setMode }}>
      {children}
    </DiagramModeContext.Provider>
  );
}

export function DiagramModeToggle() {
  const t = useTranslations("NoteReader");
  const { mode, setMode } = useContext(DiagramModeContext);

  function handleChange(value: readonly string[]) {
    const next = value[0];
    if (next === "sketch" || next === "technical") {
      setMode(next);
    }
  }

  return (
    <ToggleGroup
      value={[mode]}
      onValueChange={handleChange}
      aria-label={t("diagramStyleAria")}
    >
      <Toggle value="sketch" size="sm" className="min-w-[74px] text-xs aria-pressed:bg-card aria-pressed:shadow-xs">
        {t("sketchMode")}
      </Toggle>
      <Toggle value="technical" size="sm" className="min-w-[74px] text-xs aria-pressed:bg-card aria-pressed:shadow-xs">
        {t("technicalMode")}
      </Toggle>
    </ToggleGroup>
  );
}

export function DiagramModeSlot({
  sketch,
  technical,
}: {
  sketch: ReactNode;
  technical: ReactNode;
}) {
  const { mode } = useContext(DiagramModeContext);
  return mode === "sketch" ? sketch : technical;
}

export function CopyShareButton({ slug }: { slug: string }) {
  const t = useTranslations("Common");
  const [copied, setCopied] = useState(false);

  async function handleCopyShareLink() {
    const shareUrl = `${window.location.origin}${getNotePath(slug)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success(t("copyLinkSuccess"));
      setTimeout(() => setCopied(false), COPY_FEEDBACK_MS);
    } catch {
      toast.error(t("copyLinkError"));
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleCopyShareLink}
    >
      {copied ? (
        <Check className="size-4 text-primary" strokeWidth={1.75} />
      ) : (
        <Copy className="size-4" strokeWidth={1.75} />
      )}
      {copied ? t("copied") : t("copyShareLink")}
    </Button>
  );
}
