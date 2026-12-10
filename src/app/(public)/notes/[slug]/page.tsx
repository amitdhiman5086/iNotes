import { Suspense } from "react";
import { notFound } from "next/navigation";
import { useTranslations } from "next-intl";
import { NoteReader } from "@/features/notes/components/note-reader";
import { NoteReaderSkeleton } from "@/features/notes/components/note-reader-skeleton";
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

  const { note, trail, neighbors } = result;
  return (
    <>
      <RecordOpened slug={note.slug} />
      <NoteReader note={note} trail={trail} neighbors={neighbors} />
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
      <Suspense fallback={<NoteReaderSkeleton label={t("loading")} />}>
        <NoteLoader params={params} />
      </Suspense>
    </main>
  );
}
