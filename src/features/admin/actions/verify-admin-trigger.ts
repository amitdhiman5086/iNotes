"use server";

import { verifyTimingSafeSecret } from "@/lib/timing-safe";

export async function verifyAdminTrigger(query: string): Promise<boolean> {
  if (typeof query !== "string") {
    return false;
  }
  return verifyTimingSafeSecret(query, process.env.ADMIN_ENTRY_SECRET);
}
