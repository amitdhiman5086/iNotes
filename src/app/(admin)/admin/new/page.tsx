import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/config/constants";
import { NoteCreateForm } from "@/features/admin/components/studio/note-create-form";
import { NewNoteSkeleton } from "@/features/admin/components/studio/studio-skeletons";
import { toFolderOptions } from "@/features/admin/studio/meta";
import { listOwnerFolders } from "@/features/folders/queries";
import { settle } from "@/features/notes/public-data";
import {
  createSupabaseServerClient,
  requireOwnerUser,
} from "@/lib/supabase/server";

async function NewNoteLoader() {
  const user = await requireOwnerUser();
  const supabase = await createSupabaseServerClient();
  const folders = await settle(() => listOwnerFolders(supabase, user.id), []);
  return <NoteCreateForm folderOptions={toFolderOptions(folders)} />;
}

export default async function NewNotePage() {
  const t = await getTranslations("Studio");

  return (
    <main id="main" className="flex-1">
      <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-hand text-3xl font-bold leading-none text-foreground">
            {t("newTitle")}
          </h1>
          <Link
            href={ROUTES.admin}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <ArrowLeft className="size-4" strokeWidth={1.75} />
            {t("backToAdmin")}
          </Link>
        </header>
        <Suspense fallback={<NewNoteSkeleton label={t("loading")} />}>
          <NewNoteLoader />
        </Suspense>
      </div>
    </main>
  );
}
