import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { BlockStudio } from "@/features/admin/components/studio/block-studio";
import { toFolderOptions } from "@/features/admin/studio/meta";
import { listOwnerFolders } from "@/features/folders/queries";
import { isUuid } from "@/features/folders/validation";
import { settle } from "@/features/notes/public-data";
import { getOwnerNoteById } from "@/features/notes/queries";
import {
  createSupabaseServerClient,
  requireOwnerUser,
} from "@/lib/supabase/server";

async function StudioLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const user = await requireOwnerUser();
  const supabase = await createSupabaseServerClient();
  const [note, folders] = await Promise.all([
    getOwnerNoteById(supabase, user.id, id),
    settle(() => listOwnerFolders(supabase, user.id), []),
  ]);
  if (!note) notFound();

  return <BlockStudio note={note} folderOptions={toFolderOptions(folders)} />;
}

export default async function EditNotePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const t = await getTranslations("Studio");

  return (
    <main id="main" className="flex-1">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-4xl px-4 py-10 text-sm text-muted-foreground">
            {t("loading")}
          </div>
        }
      >
        <StudioLoader params={params} />
      </Suspense>
    </main>
  );
}
