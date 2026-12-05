import { Suspense, type ReactNode } from "react";
import { requireOwnerUser } from "@/lib/supabase/server";

async function AdminAuthGate({ children }: { children: ReactNode }) {
  await requireOwnerUser();
  return <>{children}</>;
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-4xl px-4 py-10 text-sm text-muted-foreground">
          Checking session...
        </div>
      }
    >
      <AdminAuthGate>{children}</AdminAuthGate>
    </Suspense>
  );
}
