import type enMessages from "../../../../messages/en.json";
import type { AdminActionError } from "@/features/admin/action-result";

export type AdminMessageKey = keyof typeof enMessages.Admin;

export const ADMIN_ACTION_ERROR_KEYS: Record<AdminActionError, AdminMessageKey> =
  {
    unauthorized: "errorUnauthorized",
    invalid: "errorInvalid",
    notFound: "errorNotFound",
    slugTaken: "errorSlugTaken",
    cycle: "errorCycle",
    hasChildren: "errorHasChildren",
    conflict: "errorConflict",
    failed: "errorFailed",
  };
