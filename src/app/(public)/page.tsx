import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { LibraryView } from "@/features/notes/components/library-view";
import { loadPublicLibrary } from "@/features/notes/public-data";
import { getPublicSupabaseClient } from "@/lib/supabase/public";

async function LibraryLoader() {
  const client = await getPublicSupabaseClient();
  const { notes, series } = await loadPublicLibrary(client);
  return <LibraryView notes={notes} series={series} />;
}

export default function HomePage() {
  const t = useTranslations("Library");
  return (
    <main id="main" className="flex-1">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-4xl px-4 py-10 text-sm text-muted-foreground">
            {t("loading")}
          </div>
        }
      >
        <LibraryLoader />
      </Suspense>
    </main>
  );
}
