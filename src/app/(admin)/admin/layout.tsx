import { Suspense, type ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { AdminDrawerSkeleton } from "@/features/admin/components/admin-skeletons";
import { requireOwnerUser } from "@/lib/supabase/server";

async function AdminAuthGate({ children }: { children: ReactNode }) {
  await requireOwnerUser();
  return <>{children}</>;
}

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const t = await getTranslations("Admin");

  return (
    <Suspense
      fallback={
        <main id="main" className="flex-1">
          <AdminDrawerSkeleton label={t("checkingSession")} />
        </main>
      }
    >
      <AdminAuthGate>{children}</AdminAuthGate>
    </Suspense>
  );
}
