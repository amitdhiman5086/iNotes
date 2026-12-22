"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ChevronDown,
  FilePlus2,
  FolderPlus,
  LogOut,
  Plus,
  User,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ROUTES } from "@/config/constants";
import { FolderFormDialog } from "@/features/admin/components/folder-form-dialog";
import { toFolderOptions } from "@/features/admin/studio/meta";
import { ownerFoldersQuery } from "@/features/folders/owner-query";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export function AdminHeaderActions({ ownerId }: { ownerId: string }) {
  const t = useTranslations("Admin");
  const tCommon = useTranslations("Common");
  const { data: folders = [] } = useQuery(ownerFoldersQuery(ownerId));
  const [createFolderOpen, setCreateFolderOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSignOut() {
    setIsSigningOut(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signOut();
      if (error) {
        toast.error(error.message || t("signOutError"));
        setIsSigningOut(false);
        return;
      }
      // Full document navigation clears Next.js <Activity> hidden route state and segment caches.
      window.location.assign(ROUTES.login);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("signOutError"));
      setIsSigningOut(false);
    }
  }

  return (
    <div className="flex shrink-0 items-center gap-3 md:gap-2">
      <div className="inline-flex items-center">
        <Link
          href={ROUTES.adminNew}
          className={buttonVariants({
            variant: "default",
            size: "sm",
            className: "rounded-r-none max-md:h-11 max-md:px-3",
          })}
        >
          <Plus className="size-3.5" strokeWidth={1.75} />
          {t("newNote")}
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="default"
                size="sm"
                aria-label={t("newMenuAria")}
                className="rounded-l-none border-l border-primary-foreground/25 px-1.5 max-md:h-11 max-md:w-11 max-md:after:hidden"
              />
            }
          >
            <ChevronDown className="size-3.5" strokeWidth={1.75} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem render={<Link href={ROUTES.adminNew} />}>
              <FilePlus2 strokeWidth={1.75} />
              {t("newNote")}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setCreateFolderOpen(true)}>
              <FolderPlus strokeWidth={1.75} />
              {t("newFolder")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label={t("accountMenuAria")}
            />
          }
        >
          <User strokeWidth={1.75} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem render={<Link href={ROUTES.home} />}>
            <ArrowLeft strokeWidth={1.75} />
            {tCommon("publicLibrary")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={handleSignOut}
            disabled={isSigningOut}
          >
            <LogOut strokeWidth={1.75} />
            {isSigningOut ? t("signingOut") : t("signOut")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <FolderFormDialog
        mode="create"
        parentOptions={toFolderOptions(folders)}
        open={createFolderOpen}
        onOpenChange={setCreateFolderOpen}
      />
    </div>
  );
}
