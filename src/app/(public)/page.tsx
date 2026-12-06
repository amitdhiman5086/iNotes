import { LibraryView } from "@/features/notes/components/library-view";
import { getPublishedSampleNotes } from "@/data/sample-notes";

export default function HomePage() {
  const notes = getPublishedSampleNotes();
  return (
    <main className="flex-1">
      <LibraryView notes={notes} />
    </main>
  );
}
