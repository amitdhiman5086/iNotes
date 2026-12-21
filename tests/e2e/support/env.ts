export const E2E_LOCAL_PORT = 3001;
export const E2E_DEFAULT_BASE_URL = `http://localhost:${E2E_LOCAL_PORT}`;
export const VERCEL_BYPASS_HEADER = "x-vercel-protection-bypass";
export const VERCEL_BYPASS_COOKIE_HEADER = "x-vercel-set-bypass-cookie";

export interface E2EEnv {
  baseURL: string;
  bypassSecret: string | undefined;
  noteSlug: string | undefined;
  adminTrigger: string | undefined;
  ownerEmail: string | undefined;
  ownerPassword: string | undefined;
}

function optional(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export function getE2EEnv(): E2EEnv {
  return {
    baseURL: optional(process.env.PLAYWRIGHT_BASE_URL) ?? E2E_DEFAULT_BASE_URL,
    bypassSecret: optional(process.env.VERCEL_AUTOMATION_BYPASS_SECRET),
    noteSlug: optional(process.env.E2E_NOTE_SLUG),
    adminTrigger: optional(process.env.E2E_ADMIN_TRIGGER),
    ownerEmail: optional(process.env.E2E_OWNER_EMAIL),
    ownerPassword: optional(process.env.E2E_OWNER_PASSWORD),
  };
}

export function isLocalBaseURL(baseURL: string): boolean {
  const { hostname } = new URL(baseURL);
  return hostname === "localhost" || hostname === "127.0.0.1";
}
