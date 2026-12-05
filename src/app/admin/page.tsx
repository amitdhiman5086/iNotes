import { AdminShell } from "@/components/admin/admin-shell";
import { SAMPLE_NOTES } from "@/data/sample-notes";

export default function AdminPage() {
  return (
    <main className="flex-1">
      <AdminShell initialNotes={SAMPLE_NOTES} />
    </main>
  );
}
