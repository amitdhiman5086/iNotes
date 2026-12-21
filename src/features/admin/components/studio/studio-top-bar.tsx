"use client";

import { useId, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Folder, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ROUTES } from "@/config/constants";
import { cn } from "@/lib/utils";

export type SaveStatus = "saved" | "dirty" | "saving";

const STATUS_KEYS = {
  saved: "allSaved",
  dirty: "unsaved",
  saving: "saving",
} as const;

export function StudioTopBar({
  folderLabel,
  status,
  published,
  onPublishedChange,
  aiOpen,
  onToggleAi,
  settings,
  onSave,
}: {
  folderLabel: string;
  status: SaveStatus;
  published: boolean;
  onPublishedChange: (published: boolean) => void;
  aiOpen: boolean;
  onToggleAi: () => void;
  settings: ReactNode;
  onSave: () => void;
}) {
  const t = useTranslations("Studio");
  const publishId = useId();

  return (
    <div className="sticky top-0 z-30 border-b pt-[env(safe-area-inset-top)] border-border bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="flex h-14 items-center gap-2 px-3 sm:px-4">
        <Link
          href={ROUTES.admin}
          aria-label={t("backToAdmin")}
          className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
        >
          <ArrowLeft strokeWidth={1.75} />
        </Link>
        <span className="hidden min-w-0 items-center gap-1.5 truncate text-sm text-muted-foreground sm:flex">
          <Folder className="size-4 shrink-0" strokeWidth={1.75} />
          <span className="truncate">{folderLabel}</span>
        </span>
        <div className="flex-1" />
        <p
          role="status"
          className="flex items-center justify-end gap-1.5 text-xs text-muted-foreground md:min-w-[120px]"
        >
          <span
            aria-hidden="true"
            className={cn(
              "size-1.5 rounded-full transition-colors",
              status === "saved" ? "bg-muted-foreground/50" : "bg-primary"
            )}
          />
          <span className="sr-only md:not-sr-only">
            {t(STATUS_KEYS[status])}
          </span>
        </p>
        <div className="flex items-center gap-2 pl-1">
          <Switch
            id={publishId}
            checked={published}
            aria-label={t("publishSwitchAria")}
            onCheckedChange={onPublishedChange}
          />
          <Label
            htmlFor={publishId}
            aria-hidden="true"
            className="min-w-[64px] text-xs font-normal text-muted-foreground"
          >
            {published ? t("publishedLabel") : t("draftState")}
          </Label>
        </div>
        <Button
          type="button"
          variant={aiOpen ? "secondary" : "outline"}
          size="sm"
          aria-pressed={aiOpen}
          aria-label={t("aiToggle")}
          onClick={onToggleAi}
        >
          <Sparkles className="size-4 text-primary" strokeWidth={1.75} />
          <span className="hidden sm:inline">{t("aiToggle")}</span>
        </Button>
        {settings}
        <Button
          type="button"
          size="sm"
          disabled={status !== "dirty"}
          onClick={onSave}
          className="min-w-[84px] justify-center"
        >
          {status === "saving" ? t("saving") : t("saveAction")}
        </Button>
      </div>
    </div>
  );
}
