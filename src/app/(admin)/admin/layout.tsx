import { Suspense, type ReactNode } from "react";
import { getTranslations } from "next-intl/server";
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
        <div className="mx-auto w-full max-w-4xl px-4 py-10 text-sm text-muted-foreground">
          {t("checkingSession")}
        </div>
      }
    >
      <AdminAuthGate>{children}</AdminAuthGate>
    </Suspense>
  );
}
