/**
 * Single centralized source of truth for app-wide non-UI literals, routes, and locale defaults.
 */
export const APP_NAME = "iNotes" as const;
export const DEFAULT_APP_URL = "http://localhost:3000" as const;

/** Brand icon assets served from `public/` (favicon, apple-icon and OG images live in `src/app/`). */
export const BRAND_ICONS = {
  svg: "/brand/logo.svg",
  png192: "/icons/icon-192.png",
  png512: "/icons/icon-512.png",
  maskable512: "/icons/icon-maskable-512.png",
} as const;

export const DEFAULT_LOCALE = "en" as const;
export const SUPPORTED_LOCALES = [DEFAULT_LOCALE] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];

export const COPY_FEEDBACK_MS = 1600;
/** Default time a TanStack Query read stays fresh before it can refetch. */
export const QUERY_STALE_TIME_MS = 60_000;
/** Next.js cache tags for anonymous Supabase reads, by table name. */
export const PUBLIC_CACHE_TAGS = {
  notes: "public:notes",
  folders: "public:folders",
} as const;
/** Writes that bypass the app (SQL edits) refresh in the background after this. */
export const PUBLIC_CACHE_REVALIDATE_SECONDS = 60;
export const RECALL_STORAGE_KEY = "inotes:recall" as const;
export const ALL_TOPICS_KEY = "all" as const;
export const THUMBNAIL_MAX_NODES = 4;
export const CARD_TAG_LIMIT = 2;

export const ROUTES = {
  home: "/",
  notes: "/notes",
  folders: "/folders",
  login: "/login",
  admin: "/admin",
  adminNew: "/admin/new",
  adminNotes: "/admin/notes",
  apiHealth: "/api/health",
  apiAdminNotes: "/api/admin/notes",
  apiAdminFolders: "/api/admin/folders",
  apiAiFormat: "/api/ai/format",
  apiMcp: "/api/mcp",
  robots: "/robots.txt",
  sitemap: "/sitemap.xml",
} as const;

export const ROUTE_PATTERNS = {
  folder: "/(public)/folders/[slug]",
  note: "/(public)/notes/[slug]",
} as const;

export const FOLDER_INDENT_REM = 1.25;

export const FOLDER_LIMITS = {
  titleMax: 120,
  slugMax: 80,
  positionMax: 10000,
} as const;

export function getNotePath(slug: string): string {
  return `${ROUTES.notes}/${slug}`;
}

export function getAdminNotePath(id: string): string {
  return `${ROUTES.adminNotes}/${id}`;
}

export function getFolderPath(slug: string): string {
  return `${ROUTES.folders}/${slug}`;
}

export const FOLDER_PARENT_NONE_VALUE = "none" as const;

export const BLOCK_LIMITS = {
  idMax: 100,
  metaTagsMax: 12,
  metaTagMax: 40,
  headingMax: 200,
  spanTextMax: 2000,
  spansMax: 100,
  listItemsMax: 50,
  captionMax: 300,
  altMax: 300,
  titleMax: 120,
  codeMax: 20000,
  languageMax: 24,
  filenameMax: 120,
  diagramNodesMax: 12,
  diagramLabelMax: 60,
  diagramSubMax: 80,
} as const;

export const NOTE_LIMITS = {
  titleMax: 200,
  topicMax: 80,
  tagsMax: 12,
  tagMax: 40,
  blocksMax: 200,
  rawNotesMax: 20000,
  conceptMax: 4000,
} as const;

export const BLOCK_NESTING = {
  maxDepth: 2,
  childrenMax: 12,
} as const;

export const EDITOR_UNSET_VALUE = "default" as const;

export const BLOCK_ID_PREFIX = "blk_" as const;

export const NOTE_DEFAULT_TOPIC = "General" as const;

/** Media query at which the Studio docks the AI writer beside the canvas. */
export const STUDIO_DOCKED_AI_QUERY = "(min-width: 1024px)" as const;

export const NOTE_IMAGES_BUCKET = "note-images" as const;
export const STORAGE_PUBLIC_OBJECT_PREFIX =
  "/storage/v1/object/public" as const;

export const MCP_TEMPLATE_INPUT_MAX = 200 as const;
export const MCP_INTERNAL_ERROR_MESSAGE = "Internal error" as const;

export const OPENROUTER_CHAT_COMPLETIONS_URL =
  "https://openrouter.ai/api/v1/chat/completions" as const;

export const AI_FORMAT_LIMITS = {
  bodyMaxBytes: 100_000,
  modelContentMaxChars: 200_000,
  blockTypesMax: 20,
  timeoutMs: 30_000,
  suggestedTagsMax: 5,
  /** Long notes are split near this size and formatted in parallel. */
  partChars: 2_500,
} as const;

export const AI_FORMAT_ERRORS = {
  unauthorized: 401,
  invalidRequest: 400,
  payloadTooLarge: 413,
  aiUnavailable: 503,
  invalidModelOutput: 422,
  upstreamFailed: 502,
  upstreamTimeout: 504,
} as const;

export type AiFormatErrorCode = keyof typeof AI_FORMAT_ERRORS;
