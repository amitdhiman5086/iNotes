"use client";

import { useId } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Folder,
  Loader2,
  MoreHorizontal,
  Pencil,
  Save,
  Settings2,
  Sparkles,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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
  onToggleAi,
  onOpenSettings,
  onSave,
}: {
  folderLabel: string;
  status: SaveStatus;
  published: boolean;
  onPublishedChange: (published: boolean) => void;
  onToggleAi: () => void;
  onOpenSettings: () => void;
  onSave: () => void;
}) {
  const t = useTranslations("Studio");
  const publishId = useId();
  const statusLabel = t(STATUS_KEYS[status]);

  return (
    <div className="sticky top-0 z-30 border-b border-border bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="flex h-14 items-center gap-2 px-3 sm:px-4">
        <Link
          href={ROUTES.admin}
          aria-label={t("backToAdmin")}
          className={cn(
            buttonVariants({ variant: "ghost", size: "icon-sm" }),
            "max-md:size-11"
          )}
        >
          <ArrowLeft strokeWidth={1.75} />
        </Link>
        <span className="hidden min-w-0 items-center gap-1.5 truncate text-sm text-muted-foreground sm:flex">
          <Folder className="size-4 shrink-0" strokeWidth={1.75} />
          <span className="truncate">{folderLabel}</span>
        </span>
        <div className="flex-1" />

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={statusLabel}
                aria-disabled={status !== "dirty"}
                onClick={status === "dirty" ? onSave : undefined}
                className={cn(
                  "max-md:size-11",
                  status === "dirty"
                    ? "text-primary hover:text-primary"
                    : "cursor-default text-muted-foreground"
                )}
              />
            }
          >
            {status === "saving" ? (
              <Loader2
                className="size-4 animate-spin motion-reduce:animate-none"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            ) : status === "dirty" ? (
              <Pencil className="size-4" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Check className="size-4" strokeWidth={1.75} aria-hidden="true" />
            )}
          </TooltipTrigger>
          <TooltipContent>{statusLabel}</TooltipContent>
        </Tooltip>
        <span role="status" className="sr-only">
          {statusLabel}
        </span>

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

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t("moreActionsAria")}
                className="max-md:size-11"
              />
            }
          >
            <MoreHorizontal strokeWidth={1.75} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem disabled={status !== "dirty"} onClick={onSave}>
              <Save strokeWidth={1.75} />
              {t("saveAction")}
              <DropdownMenuShortcut>{t("saveShortcut")}</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onToggleAi}>
              <Sparkles className="text-primary" strokeWidth={1.75} />
              {t("aiToggle")}
              <DropdownMenuShortcut>{t("aiShortcut")}</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onOpenSettings}>
              <Settings2 strokeWidth={1.75} />
              {t("noteSettingsAction")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
