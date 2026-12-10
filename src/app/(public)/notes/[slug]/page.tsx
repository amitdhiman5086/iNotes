import { Suspense } from "react";
import { notFound } from "next/navigation";
import { useTranslations } from "next-intl";
import { NoteReader } from "@/features/notes/components/note-reader";
import { FolderBreadcrumbs } from "@/features/folders/components/folder-breadcrumbs";
import { RecordOpened } from "@/features/notes/components/record-opened";
import { loadPublicNote } from "@/features/notes/public-data";
import { getPublicSupabaseClient } from "@/lib/supabase/public";

async function NoteLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const client = await getPublicSupabaseClient();
  const result = await loadPublicNote(client, slug);

  if (!result) {
    notFound();
  }

  const { note, trail } = result;
  return (
    <>
      <RecordOpened slug={note.slug} />
      <NoteReader
        note={note}
        breadcrumbs={
          trail.length > 0 ? (
            <FolderBreadcrumbs trail={trail} current={note.title} />
          ) : undefined
        }
      />
    </>
  );
}

export default function NoteDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const t = useTranslations("NoteReader");
  return (
    <main id="main" className="flex-1">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-3xl px-4 py-10 text-sm text-muted-foreground">
            {t("loading")}
          </div>
        }
      >
        <NoteLoader params={params} />
      </Suspense>
    </main>
  );
}
