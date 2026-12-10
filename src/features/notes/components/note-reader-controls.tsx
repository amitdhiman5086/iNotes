"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Check, PencilLine, Ruler, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroup } from "@/components/ui/toggle-group";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { COPY_FEEDBACK_MS, getNotePath } from "@/config/constants";
import { INOTES_THEME, type DiagramStyle } from "@/config/theme";

interface DiagramModeContextValue {
  mode: DiagramStyle;
  setMode: (mode: DiagramStyle) => void;
}

const DiagramModeContext = createContext<DiagramModeContextValue | null>(null);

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
  const context = useContext(DiagramModeContext);
  if (!context) return null;
  const { mode, setMode } = context;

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
      className="shrink-0"
    >
      <Toggle
        value="sketch"
        size="sm"
        aria-label={t("sketchMode")}
        title={t("sketchMode")}
        className="aria-pressed:bg-card aria-pressed:shadow-xs"
      >
        <PencilLine strokeWidth={1.75} />
      </Toggle>
      <Toggle
        value="technical"
        size="sm"
        aria-label={t("technicalMode")}
        title={t("technicalMode")}
        className="aria-pressed:bg-card aria-pressed:shadow-xs"
      >
        <Ruler strokeWidth={1.75} />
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
  const mode =
    useContext(DiagramModeContext)?.mode ?? INOTES_THEME.diagramStyle;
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
      setTimeout(() => setCopied(false), COPY_FEEDBACK_MS);
    } catch {
      toast.error(t("copyLinkError"));
    }
  }

  return (
    <>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t("copyShareLink")}
              onClick={handleCopyShareLink}
            />
          }
        >
          {copied ? (
            <Check className="size-4 text-primary" strokeWidth={1.75} />
          ) : (
            <Share2 className="size-4" strokeWidth={1.75} />
          )}
        </TooltipTrigger>
        <TooltipContent>{t("copyShareLink")}</TooltipContent>
      </Tooltip>
      <span role="status" aria-live="polite" className="sr-only">
        {copied ? t("copyLinkSuccess") : ""}
      </span>
    </>
  );
}
