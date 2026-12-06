"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/constants";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export function SignOutButton() {
  const t = useTranslations("Admin");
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
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleSignOut}
      disabled={isSigningOut}
      className="min-w-[110px] justify-center"
    >
      <LogOut className="size-4" strokeWidth={1.75} />
      {isSigningOut ? t("signingOut") : t("signOut")}
    </Button>
  );
}
