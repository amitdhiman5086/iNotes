"use client";

import { useTransition } from "react";
import { Sprout } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { seedStarterContent } from "@/features/admin/actions/seed-starter";
import { ADMIN_ACTION_ERROR_KEYS } from "@/features/admin/components/action-error-key";
import { useInvalidateFolders } from "@/features/folders/use-invalidate-folders";
import { useInvalidateNotes } from "@/features/notes/use-invalidate-notes";

export function SeedStarterButton() {
  const t = useTranslations("Admin");
  const [isPending, startTransition] = useTransition();
  const invalidateFolders = useInvalidateFolders();
  const invalidateNotes = useInvalidateNotes();

  function handleSeed() {
    startTransition(async () => {
      const result = await seedStarterContent();
      if (!result.ok) {
        toast.error(t(ADMIN_ACTION_ERROR_KEYS[result.error]));
        return;
      }
      void invalidateFolders();
      void invalidateNotes();
      const { folders, notes } = result.data;
      toast.success(
        folders + notes === 0
          ? t("seedStarterNoop")
          : t("seedStarterDone", { folders, notes })
      );
    });
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleSeed}
      disabled={isPending}
      className="min-w-[150px] justify-center"
    >
      <Sprout className="size-4" strokeWidth={1.75} />
      {isPending ? t("seedStarterRunning") : t("seedStarter")}
    </Button>
  );
}
