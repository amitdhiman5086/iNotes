import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { loadAdminDashboard } from "@/features/admin/dashboard-data";
import {
  createSupabaseServerClient,
  requireOwnerUser,
} from "@/lib/supabase/server";

async function AdminPageContent() {
  const user = await requireOwnerUser();
  const supabase = await createSupabaseServerClient();
  const { notes, folders } = await loadAdminDashboard(supabase, user.id);
  return <AdminShell notes={notes} folders={folders} />;
}

export default async function AdminPage() {
  const t = await getTranslations("Admin");

  return (
    <main id="main" className="flex-1">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-4xl px-4 py-10 text-sm text-muted-foreground">
            {t("loading")}
          </div>
        }
      >
        <AdminPageContent />
      </Suspense>
    </main>
  );
}
