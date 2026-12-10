import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { LogoMark } from "@/components/brand/logo-mark";
import { AdminFolders } from "@/features/admin/components/admin-folders";
import { AdminInventory } from "@/features/admin/components/admin-inventory";
import { SignOutButton } from "@/features/admin/components/sign-out-button";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ADMIN_TABS, ROUTES } from "@/config/constants";
import type { AdminDashboardData } from "@/features/admin/dashboard-data";
import { toFolderOptions } from "@/features/admin/studio/meta";

export async function AdminShell({ notes, folders }: AdminDashboardData) {
  const [t, tCommon] = await Promise.all([
    getTranslations("Admin"),
    getTranslations("Common"),
  ]);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card px-5 py-4 shadow-xs">
        <div className="flex items-center gap-3">
          <LogoMark className="size-10 shrink-0" />
          <div>
            <h1 className="font-hand text-3xl font-bold leading-none text-foreground">
              {t("title")}
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              {t("description")}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={ROUTES.home}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <ArrowLeft className="size-4" strokeWidth={1.75} />
            {tCommon("publicLibrary")}
          </Link>
          <SignOutButton />
        </div>
      </header>

      <Tabs defaultValue={ADMIN_TABS.notes} className="space-y-4">
        <TabsList>
          <TabsTrigger value={ADMIN_TABS.notes}>
            {t("tabsNotes", { count: notes?.length ?? 0 })}
          </TabsTrigger>
          <TabsTrigger value={ADMIN_TABS.folders}>
            {t("tabsFolders", { count: folders?.length ?? 0 })}
          </TabsTrigger>
          <TabsTrigger value={ADMIN_TABS.setup}>{t("tabsRoadmap")}</TabsTrigger>
        </TabsList>

        <TabsContent value={ADMIN_TABS.notes} keepMounted className="space-y-4">
          {notes ? (
            <AdminInventory
              notes={notes}
              folderOptions={toFolderOptions(folders ?? [])}
            />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle as="h2" className="font-hand text-2xl font-bold">
                  {t("inventoryTitle")}
                </CardTitle>
                <CardDescription role="alert">
                  {t("notesLoadError")}
                </CardDescription>
              </CardHeader>
            </Card>
          )}
        </TabsContent>

        <TabsContent value={ADMIN_TABS.folders} keepMounted>
          <AdminFolders folders={folders} />
        </TabsContent>

        <TabsContent value={ADMIN_TABS.setup} keepMounted>
          <Card>
            <CardHeader>
              <CardTitle as="h2" className="flex items-center gap-2 font-hand text-2xl font-bold">
                <Sparkles className="size-4 text-primary" strokeWidth={1.75} />
                {t("roadmapTitle")}
              </CardTitle>
              <CardDescription>{t("roadmapDescription")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-foreground">
              <p>
                <strong>{t("roadmapSlice2Label")}</strong>{" "}
                {t("roadmapSlice2Text")}
              </p>
              <p>
                <strong>{t("roadmapSlice3Label")}</strong>{" "}
                {t.rich("roadmapSlice3Text", {
                  route: ROUTES.login,
                  code: (chunks) => <code className="font-mono">{chunks}</code>,
                })}
              </p>
              <p>
                <strong>{t("roadmapSlice4Label")}</strong>{" "}
                {t("roadmapSlice4Text")}
              </p>
              <p>
                <strong>{t("roadmapSlice5Label")}</strong>{" "}
                {t.rich("roadmapSlice5Text", {
                  route: ROUTES.apiAiFormat,
                  code: (chunks) => <code className="font-mono">{chunks}</code>,
                })}
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
