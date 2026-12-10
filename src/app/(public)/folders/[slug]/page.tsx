import { Suspense } from "react";
import { notFound } from "next/navigation";
import { useTranslations } from "next-intl";
import { FolderBrowseView } from "@/features/folders/components/folder-browse-view";
import { loadPublicFolder } from "@/features/folders/public-data";
import { getPublicSupabaseClient } from "@/lib/supabase/public";

async function FolderLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const client = await getPublicSupabaseClient();
  const result = await loadPublicFolder(client, slug);

  if (!result) {
    notFound();
  }

  return (
    <FolderBrowseView
      trail={result.trail}
      chapters={result.children}
      notes={result.notes}
    />
  );
}

export default function FolderPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const t = useTranslations("Folders");
  return (
    <main id="main" className="flex-1">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-4xl px-4 py-10 text-sm text-muted-foreground">
            {t("loading")}
          </div>
        }
      >
        <FolderLoader params={params} />
      </Suspense>
    </main>
  );
}
