# Architecture (`ARCHITECTURE.md`)

Blueprint for `iNotes`: a modular Next.js App Router + Supabase + `shadcn/ui` Block Registry + MCP 2.0 application ready for the PR Factory (`amit/* -> develop`) and Release Factory (`develop -> main`).

---

## 1. Repository & `src/` Layout

```text
iNotes/
├── AGENTS.md                       # Universal agent rulebook
├── CLAUDE.md                       # Thin pointer to AGENTS.md & canonical docs
├── PRODUCT.md                      # Locked product scope & principles
├── ROADMAP.md                      # Locked phase roadmap
├── DESIGN.md                       # Field Notebook + shadcn/ui + motion contract
├── ARCHITECTURE.md                 # This file
├── BLOCK_REGISTRY.md               # Pure shadcn/ui Block Registry & MCP AI contract
├── NOTE_FORMAT.md                  # Superseded transition pointer -> BLOCK_REGISTRY.md
├── docs/
│   ├── adr/                        # Architecture Decision Records (0001, 0002)
│   ├── lessons/                    # Self-learning loop ledger
│   └── design-explorer.html        # Reference taste explorer
├── supabase/
│   └── migrations/                 # Timestamped SQL migrations with rollback notes
├── messages/
│   └── en.json                     # Default i18n message catalog (next-intl)
├── tests/
│   ├── unit/                       # Block registry, folders, folder/note queries, MCP, auth, UI unit tests (Vitest)
│   └── e2e/                        # Playwright smoke checks (Staging & Production)
├── .env.example                    # Required env var names only (zero secrets)
└── src/
    ├── app/                        # Thin Next.js App Router entrypoints only
    │   ├── layout.tsx              # Fonts (Caveat, Atkinson Hyperlegible, JetBrains Mono) + Toaster + NextIntlClientProvider
    │   ├── globals.css             # shadcn/ui CSS tokens synced with src/config/theme.ts
    │   ├── robots.ts               # (Phase 2) Disallow /admin, /login, /api/mcp
    │   ├── sitemap.ts              # (Phase 2) Dynamic published notes + public folders
    │   ├── (public)/               # Public read-only routes (no URL prefix)
    │   │   ├── page.tsx            # Public Library (published notes, folder browse, search)
    │   │   ├── notes/[slug]/page.tsx       # Public Visual Note Reader
    │   │   └── folders/[slug]/page.tsx     # (Phase 3) Series / Chapter browse
    │   ├── (admin)/                # Owner-only routes (shared noindex layout, no URL prefix)
    │   │   ├── layout.tsx          # Metadata robots: { index: false, follow: false }
    │   │   ├── login/page.tsx      # Owner login (Supabase Auth)
    │   │   └── admin/
    │   │       ├── layout.tsx      # Server auth guard (redirects unauthenticated -> /login)
    │   │       ├── page.tsx        # Admin Dashboard (all notes, Draft/Published switch, folders)
    │   │       ├── new/page.tsx    # Create note (metadata + folder); blocks are edited on the next screen
    │   │       └── notes/[id]/page.tsx     # Block Studio: metadata, per-block editors, reorder, live preview, AI Assist insert, delete
    │   └── api/
    │       ├── ai/format/route.ts  # POST /api/ai/format (owner-only AI Assist preview; thin wrapper over features/admin/ai/format.ts)
    │       ├── health/route.ts     # GET /api/health -> { status: "ok", version }
    │       └── mcp/route.ts        # (Phase 5) Stateless Streamable HTTP MCP 2.0 endpoint
    ├── blocks/                     # Pure shadcn/ui Block Registry (zero Markdown parser)
    │   ├── types.ts                # BlockInstance { id, type, props, children?, meta? } & BlockDefinition
    │   ├── registry.ts             # Registry map, safe lookup, getAiBlockCatalog(), extractPlainText()
    │   ├── renderer.tsx            # BlockRenderer: registry lookup with safe unknown-block fallback
    │   ├── definitions/            # One module per block (heading, paragraph, list, arrow_flow, sketch, image, callout, code)
    │   └── index.ts                # Barrel exports
    ├── mcp/                        # Model Context Protocol 2.0 server (mcp-handler v2 + @modelcontextprotocol/server v2)
    │   ├── types.ts                # Protocol constants, URIs, tool/prompt/resource contracts
    │   ├── auth.ts                 # Timing-safe bearer token verification for withMcpAuth
    │   ├── resources/              # Read-only context URIs (blocks registry, folder tree, notes)
    │   ├── tools/                  # Executable actions (list/add/update/reorder blocks, folders, notes)
    │   ├── prompts/                # Reusable anti-slop note & diagram prompts
    │   ├── server.ts               # Framework-agnostic capability registrar
    │   └── index.ts                # Barrel exports
    ├── features/                   # Domain modules (RSC-first, thin client leaves)
    │   ├── notes/                  # components/ (LibraryView, NoteReader, SketchDiagram) + queries/actions
    │   ├── folders/                # types.ts, tree.ts (Series -> Chapters -> Notes) + UI/queries
    │   ├── admin/                  # components/ (AdminShell, AdminInventory, AdminFolders, dialogs) + actions/ (secret search, starter seed) + ai/ (prompt builder, model output parser, OpenRouter client, format handler); components/studio/ (BlockStudio, BlockListEditor, BlockPreview, NoteMetaFields, AiAssistDialog) + studio/ (pure reducer, block factory, meta draft helpers); note create/save/delete/publish in notes/actions.ts (saves are optimistic-concurrency on `updated_at`, owner writes keep each block's `meta.author` and default to `human`), folder CRUD in folders/actions.ts; per-block editors live in `src/blocks/editors/`
    │   └── auth/                   # components/ (LoginForm)
    ├── components/
    │   ├── ui/                     # Strictly shadcn/ui CLI-installed primitives
    │   └── providers/              # App-wide providers (MotionProvider, QueryProvider)
    ├── config/
    │   ├── theme.ts                # Single editable theme & design token config
    │   ├── constants.ts            # Shared routes, non-UI literals, locale defaults
    │   └── query-keys.ts           # TanStack Query key factory (published vs owner keys)
    ├── i18n/
    │   └── request.ts              # next-intl server request locale & message loader
    ├── lib/
    │   ├── supabase/               # browser.ts, server.ts, auth.ts
    │   ├── query-client.ts         # QueryClient per server render, one in the browser
    │   ├── fetch-json.ts           # JSON GET helper for client query functions
    │   ├── markdown/               # Legacy Phase 0 fixture parser (removed in Phase 4)
    │   └── utils.ts                # shadcn/ui class helper
    └── proxy.ts                    # Next.js 16 session refresh + /admin redirect guard
```

### Read Caching

- **Published reads (server):** `src/lib/supabase/public-fetch.ts` caches anonymous Supabase GETs in the Next.js fetch cache, tagged per table (`PUBLIC_CACHE_TAGS`). `revalidatePublicContent()` expires every tag after a write. Writes that bypass this deployment (SQL edits, another environment) appear after `PUBLIC_CACHE_REVALIDATE_SECONDS`, and the first request after that can still get the old copy.
- **Owner reads (client):** `/admin` hydrates TanStack Query from the server. Refetches use `/api/admin/notes` and `/api/admin/folders` (owner session, `private, no-store`). Mutations call `useInvalidateNotes()` / `useInvalidateFolders()`.
- **Never cached:** Studio note detail, because saves compare `updated_at`, and AI chat requests.

### Component & i18n Boundaries

- **Server-First Donut/Sandwich Composition:** Keep pages, layouts, data fetchers, and static presentation as React Server Components. Push `"use client"` down to the smallest interactive leaves and pass Server Component `children`/slots into Client wrappers.
- **Centralized i18n & Constants:** Read all user-facing UI strings from `messages/<locale>.json` via `next-intl` and import shared non-UI literals from `src/config/constants.ts`.
- **Route Group Separation:** Keep `(public)` and `(admin)` under `src/app/` so URL paths remain clean while `(admin)/layout.tsx` enforces `noindex, nofollow` across `/login` and `/admin/*`.

---

## 2. Database Schema (Supabase Postgres + RLS)

All schema changes live in timestamped SQL files under `supabase/migrations/` with explicit rollback comments.

### Table: `public.folders` (Phase 3)

```sql
create table public.folders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  parent_id uuid references public.folders(id) on delete cascade,
  slug text not null unique,
  title text not null,
  description text,
  position integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint folders_parent_not_self check (parent_id is null or parent_id <> id)
);
```

A `before insert or update of parent_id` trigger (`prevent_folder_cycle`) rejects multi-node cycles; `buildFolderTree` keeps a cycle guard as defense in depth.

Supports Series -> Chapters -> Notes (and optional standalone notes) using a single self-referencing tree with deterministic `position` ordering.

### Table: `public.notes` (Phase 0 base, extended in Phases 3–4)

```sql
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  folder_id uuid references public.folders(id) on delete set null,
  slug text not null unique,
  title text not null,
  topic text not null default 'General',
  tags text[] not null default '{}',
  blocks jsonb not null default '[]'::jsonb,
  content_md text not null default '', -- legacy Phase 0 column retired after Phase 4
  status text not null default 'draft' check (status in ('draft', 'published')),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);
```

### Auth, Storage & Row Level Security (RLS)

- **Single-Owner Auth:** Disable public signups in Supabase Auth. Only the owner account exists for `/login` and `/admin`.
- **RLS on `public.folders` and `public.notes`:**
  - `anon` + `authenticated` (`SELECT`): allowed only when `status = 'published'`.
  - `authenticated` owner (`auth.uid() = owner_id`): full `SELECT`, `INSERT`, `UPDATE`, `DELETE`.
- **Image Storage (Phase 4):** Uploaded `image` block assets live in the `note-images` Supabase Storage bucket (5 MiB limit; png/jpeg/webp/gif/avif, no SVG). The bucket is public, so images are read through their public object URL; there is no public `SELECT` policy, so objects cannot be listed. Owner-only `SELECT`/`INSERT`/`UPDATE`/`DELETE` policies require the first path segment to be `auth.uid()` (convention: `<auth.uid()>/<note-id>/<file>`).
- Next.js `src/proxy.ts` refreshes Supabase sessions and redirects unauthenticated `/admin/*` requests to `/login`.

---

## 3. Hidden Admin Entry & SEO Boundaries (Phase 2)

1. **Zero Public Admin Links:** Neither `/` nor `/notes/[slug]` renders a visible link to `/admin` or `/login`.
2. **Server-Verified Search Trigger:** When the user enters a search string in the public library search box and submits (or matches zero public notes), a Server Action compares the query against `ADMIN_ENTRY_SECRET` using timing-safe comparison. Browser JS never receives the secret string.
3. **Reveal & Authenticate:** On an exact match, the UI reveals an action button to open `/admin`, which routes through the existing Supabase Email + Password `/login` flow.
4. **Search Engine Exclusions:**
   - `src/app/(admin)/layout.tsx` sets `robots: { index: false, follow: false }`.
   - `src/app/robots.ts` disallows `/admin`, `/login`, and `/api/mcp`.
   - `src/app/sitemap.ts` queries Supabase for published notes (`/notes/[slug]`) and published folders (`/folders/[slug]`) only.

---

## 4. Block Registry & MCP 2.0 Server Flow (Phases 4–5)

### Block Registry (`src/blocks/`)
- Pure `shadcn/ui` block definitions registered in `src/blocks/registry.ts`.
- Simple JSON block envelope stored in `public.notes.blocks`: `{ id, type, props, children?, meta? }` (no `version` key), validated by `src/blocks/schema.ts` (`zod`; unknown `type` strings parse and degrade at render).
- `blockRegistry.getAiBlockCatalog()` produces the live machine-readable schema, usage rules, and examples consumed by both internal AI Assist and MCP clients.

### MCP 2.0 Server (`src/mcp/` + `src/app/api/mcp/route.ts`)
- Built for the **MCP 2.0 (2026-07-28) Stateless Streamable HTTP** specification using `mcp-handler@^2`, `@modelcontextprotocol/server@^2`, and `zod@^4`.
- Single route endpoint at `/api/mcp` (`GET`, `POST`, `DELETE`) — no legacy split SSE connections.
- Clean separation inside `src/mcp/`:
  - `resources/`: `inotes://blocks/registry`, `inotes://blocks/{type}`, `inotes://folders/tree`, `inotes://notes/{slug}` (published content only, read via the anon Supabase client).
  - `tools/`: `list_blocks`, `get_block_definition`, `list_folders`, `create_folder`, `create_note`, `append_blocks`, `update_block`, `reorder_blocks`, `publish_note` (with MCP read-only/destructive annotations).
    - Block writes pass `validateBlocksForWrite` (`src/blocks/validation.ts`) against `blockRegistry` before any Supabase call.
    - Writes and owner reads use a service-role client (`src/lib/supabase/service.ts`) that must only be imported from server code (enforced by a unit test) and are scoped by `owner_id = MCP_OWNER_ID`; they fail closed (`unavailable`) when `SUPABASE_SERVICE_ROLE_KEY` or `MCP_OWNER_ID` is missing.
    - Shared owner-scoped persistence lives in `features/*/mutations.ts`; block edits use an `updated_at` guard and report `conflict` on concurrent changes.
    - Every successful write revalidates the public paths.
  - `prompts/`: `format_raw_notes`, `explain_with_diagram` (anti-slop rules plus the live block catalog, in `prompts/templates.ts`).
  - `auth.ts`: `withMcpAuth` (`required: true`) bearer token check against `MCP_API_TOKEN` using `crypto.timingSafeEqual`; every `/api/mcp` request needs the token and an unset token rejects all requests.

### Internal AI Assist (`src/features/admin/ai/` + `src/app/api/ai/format/route.ts`)

- `POST /api/ai/format` requires an owner session (`getOwnerSession()`, `getUser()`), sends raw notes, `getAiBlockCatalog()`, and the anti-slop rules to OpenRouter, and returns `{ blocks, meta?, dropped?, failedParts?, totalParts?, failedText? }`. Notes longer than `AI_FORMAT_LIMITS.partChars` are split at paragraph breaks and formatted in parallel (`features/admin/ai/format-notes.ts`). Each block is validated with `validateBlocksForWrite` on its own, so a bad block is dropped and counted instead of failing the reply; failed parts come back as `failedText` for a one-click retry. Optional `meta` (`topic`, `tags`) suggestions are dropped if malformed. It never saves: the Studio appends the blocks, fills only an empty topic or empty tags, and offers one-step Undo until the owner edits again.
- Request: JSON `{ rawNotes, title?, blockTypes? }` (strict). Errors are `{ error }` codes only: `unauthorized` 401, `invalidRequest` 400, `payloadTooLarge` 413, `aiUnavailable` 503, `invalidModelOutput` 422, `upstreamFailed` 502, `upstreamTimeout` 504. Upstream text and the API key never reach the response.

---

## 5. Environment Variables (`.env.example` Names Only)

Never commit real values. Document only variable names in `.env.example`:

- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase publishable anon key
- `ADMIN_ENTRY_SECRET` — Server-only secret string for the hidden search trigger
- `MCP_API_TOKEN` — Server-only bearer token required on every `/api/mcp` request
- `SUPABASE_SERVICE_ROLE_KEY` — Server-only service-role key used by MCP write tools (bypasses RLS; every write is scoped by `owner_id`)
- `MCP_OWNER_ID` — Auth user id (uuid) that owns all content written through MCP tools
- `OPENROUTER_API_KEY` — Server-only OpenRouter API key
- `OPENROUTER_MODEL` — Configurable OpenRouter model ID
- `NEXT_PUBLIC_APP_URL` — Canonical app origin (used for share links and sitemap)

Optional, test-side only (read by `tests/e2e/support/env.ts`, never by the app): `PLAYWRIGHT_BASE_URL`, `VERCEL_AUTOMATION_BYPASS_SECRET`, `E2E_NOTE_SLUG`, `E2E_ADMIN_TRIGGER`.

---

## 6. Release Factory Verification Seams

- **Health Endpoint:** `GET /api/health` returns `200 OK` with `{ status: "ok", version }`.
- **Unit Tests (`npm test`):** Cover block registry, folder tree, MCP foundation/auth, Supabase auth guards, theme tokens, i18n constants, and UI views.
- **Playwright E2E Smoke Suite (`npm run test:e2e`, `tests/e2e/smoke.spec.ts`):** Verify `/api/health`, public library, hidden admin trigger, `sitemap.xml`/`robots.txt`, published note rendering, and `/admin` auth redirect on desktop and mobile Chromium projects.
  - **Setup:** `npx playwright install chromium` once. With `PLAYWRIGHT_BASE_URL` unset, the suite targets `http://localhost:3001` and starts (or reuses) `next dev -p 3001`.
  - **Remote targets:** `PLAYWRIGHT_BASE_URL=<staging-url> VERCEL_AUTOMATION_BYPASS_SECRET=<secret> npm run test:e2e`. The bypass header is sent only when the secret is set; a protected target without it fails the health check.
  - **Skips (never false passes):** the note test skips when no published note exists (set `E2E_NOTE_SLUG` to pin one; a bad slug fails). The admin reveal test skips unless `E2E_ADMIN_TRIGGER` equals the target's `ADMIN_ENTRY_SECRET`. The wrong-secret test always runs.
