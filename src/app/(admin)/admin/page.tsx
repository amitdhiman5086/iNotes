import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { SAMPLE_NOTES } from "@/data/sample-notes";
import { requireOwnerUser } from "@/lib/supabase/server";

async function AdminPageContent() {
  await requireOwnerUser();
  return <AdminShell initialNotes={SAMPLE_NOTES} />;
}

export default async function AdminPage() {
  const t = await getTranslations("Admin");

  return (
    <main className="flex-1">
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
