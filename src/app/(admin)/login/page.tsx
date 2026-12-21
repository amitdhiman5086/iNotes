import { Suspense } from "react";
import { cookies } from "next/headers";
import Link from "next/link";
import { LogoMark } from "@/components/brand/logo-mark";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { LoginForm } from "@/features/auth/components/login-form";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { ROUTES } from "@/config/constants";
import { hasSupabaseEnv, sanitizeNextPath } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function LoginGate({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const [resolvedSearchParams, tLogin, tCommon] = await Promise.all([
    searchParams,
    getTranslations("Login"),
    getTranslations("Common"),
  ]);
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

  return (
    <div className="w-full max-w-md space-y-4">
      <Card>
        <CardHeader className="space-y-1">
          <LogoMark className="mb-3 size-12" />
          <h1 className="font-hand text-3xl font-bold leading-none text-foreground">
            {tLogin("title")}
          </h1>
          <CardDescription>{tLogin("description")}</CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm redirectTo={redirectTo} />
        </CardContent>
      </Card>

      <div className="flex justify-center">
        <Link
          href={ROUTES.home}
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          <ArrowLeft className="size-4" strokeWidth={1.75} />
          {tCommon("publicLibrary")}
        </Link>
      </div>
    </div>
  );
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const t = await getTranslations("Login");

  return (
    <main id="main" className="flex flex-1 items-center justify-center px-4 py-10">
      <Suspense
        fallback={
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
            {t("loading")}
          </div>
        }
      >
        <LoginGate searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
