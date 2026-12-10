import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { LibrarySkeleton } from "@/features/notes/components/library-skeleton";
import { LibraryView } from "@/features/notes/components/library-view";
import { loadPublicLibrary } from "@/features/notes/public-data";
import { getPublicSupabaseClient } from "@/lib/supabase/public";

async function LibraryLoader() {
  const client = await getPublicSupabaseClient();
  const { notes, series } = await loadPublicLibrary(client);
  return (
    <LibraryView notes={notes} series={series} now={new Date().toISOString()} />
  );
}

export default function HomePage() {
  const t = useTranslations("Library");
  return (
    <main id="main" className="flex-1">
      <Suspense fallback={<LibrarySkeleton label={t("loading")} />}>
        <LibraryLoader />
      </Suspense>
    </main>
  );
}
