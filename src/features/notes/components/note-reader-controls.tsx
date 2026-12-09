"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

  function handleChange(value: unknown) {
    if (value === "sketch" || value === "technical") {
      setMode(value);
    }
  }

  return (
    <Tabs
      value={mode}
      onValueChange={handleChange}
      aria-label={t("diagramStyleAria")}
    >
      <TabsList className="group-data-horizontal/tabs:h-7">
        <TabsTrigger value="sketch" className="min-w-[74px] text-xs">
          {t("sketchMode")}
        </TabsTrigger>
        <TabsTrigger value="technical" className="min-w-[74px] text-xs">
          {t("technicalMode")}
        </TabsTrigger>
      </TabsList>
    </Tabs>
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
