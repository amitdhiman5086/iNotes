import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getTranslations } from "next-intl/server";
import { LogoMark } from "@/components/brand/logo-mark";
import { folderKeys, noteKeys } from "@/config/query-keys";
import { AdminDrawer } from "@/features/admin/components/admin-drawer";
import { AdminHeaderActions } from "@/features/admin/components/admin-header-actions";
import type { AdminDashboardData } from "@/features/admin/dashboard-data";
import { getCurrentTimestampMs } from "@/features/notes/format";
import { getQueryClient } from "@/lib/query-client";

export async function AdminShell({
  ownerId,
  notes,
  folders,
  nowMs = getCurrentTimestampMs(),
}: AdminDashboardData & { ownerId: string; nowMs?: number }) {
  const t = await getTranslations("Admin");
  const queryClient = getQueryClient();
  if (notes) queryClient.setQueryData(noteKeys.owner.list(ownerId), notes);
  if (folders) {
    queryClient.setQueryData(folderKeys.owner.list(ownerId), folders);
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
        <header className="mb-6 flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <LogoMark className="size-10 shrink-0" />
            <h1 className="truncate font-hand text-3xl font-bold leading-none text-foreground">
              {t("title")}
            </h1>
          </div>

          <AdminHeaderActions ownerId={ownerId} />
        </header>

        <AdminDrawer ownerId={ownerId} nowMs={nowMs} />
      </div>
    </HydrationBoundary>
  );
}
