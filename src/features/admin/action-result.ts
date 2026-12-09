export type AdminActionError =
  | "unauthorized"
  | "invalid"
  | "notFound"
  | "slugTaken"
  | "cycle"
  | "hasChildren"
  | "conflict"
  | "failed";

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: AdminActionError };

const UNIQUE_VIOLATION = "23505";
const CHECK_VIOLATION = "23514";
const FOREIGN_KEY_VIOLATION = "23503";

export function toActionError(
  error: { code?: string } | null
): AdminActionError {
  if (error?.code === UNIQUE_VIOLATION) return "slugTaken";
  if (error?.code === CHECK_VIOLATION) return "cycle";
  if (error?.code === FOREIGN_KEY_VIOLATION) return "invalid";
  return "failed";
}
