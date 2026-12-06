import { Suspense } from "react";
import { notFound } from "next/navigation";
import { useTranslations } from "next-intl";
import { NoteReader } from "@/features/notes/components/note-reader";
import { getSampleNoteBySlug } from "@/data/sample-notes";

async function NoteLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const note = getSampleNoteBySlug(slug);

  if (!note || note.status !== "published") {
    notFound();
  }

  return <NoteReader note={note} />;
}

export default function NoteDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const t = useTranslations("NoteReader");
  return (
    <main className="flex-1">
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
