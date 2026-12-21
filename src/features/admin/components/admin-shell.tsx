import { getTranslations } from "next-intl/server";
import { LogoMark } from "@/components/brand/logo-mark";
import { AdminDrawer } from "@/features/admin/components/admin-drawer";
import { AdminHeaderActions } from "@/features/admin/components/admin-header-actions";
import type { AdminDashboardData } from "@/features/admin/dashboard-data";
import { toFolderOptions } from "@/features/admin/studio/meta";
import { getCurrentTimestampMs } from "@/features/notes/format";

export async function AdminShell({
  notes,
  folders,
  nowMs = getCurrentTimestampMs(),
}: AdminDashboardData & { nowMs?: number }) {
  const t = await getTranslations("Admin");

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="mb-6 flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <LogoMark className="size-10 shrink-0" />
          <h1 className="truncate font-hand text-3xl font-bold leading-none text-foreground">
            {t("title")}
          </h1>
        </div>

        <AdminHeaderActions folderOptions={toFolderOptions(folders ?? [])} />
      </header>

      <AdminDrawer notes={notes} folders={folders} nowMs={nowMs} />
    </div>
  );
}
