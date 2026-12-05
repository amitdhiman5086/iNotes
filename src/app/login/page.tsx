import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { hasSupabaseEnv, sanitizeNextPath } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function LoginGate({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const resolvedSearchParams = await searchParams;
  const rawNext = Array.isArray(resolvedSearchParams.next)
    ? resolvedSearchParams.next[0]
    : resolvedSearchParams.next;
  const redirectTo = sanitizeNextPath(rawNext);

  if (
    hasSupabaseEnv({
      url: process.env.NEXT_PUBLIC_SUPABASE_URL,
      anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    })
  ) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      redirect(redirectTo);
    }
  } else {
    await cookies();
  }

  return <LoginForm redirectTo={redirectTo} />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <Suspense
        fallback={
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
            Loading sign-in...
          </div>
        }
      >
        <LoginGate searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
