import { ownerReadResponse } from "@/features/admin/owner-read";
import { listOwnerNotes } from "@/features/notes/queries";

export async function GET() {
  return ownerReadResponse(listOwnerNotes);
}
