import { ownerReadResponse } from "@/features/admin/owner-read";
import { listOwnerFolders } from "@/features/folders/queries";

export async function GET() {
  return ownerReadResponse(listOwnerFolders);
}
