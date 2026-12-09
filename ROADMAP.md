# Roadmap (`ROADMAP.md`)

`iNotes` builds one phase at a time in **Hybrid mode**: agree on each phase's design first, then deliver clean `S`/`M` PRs through the PR Factory (`amit/* -> develop`) and Release Factory (`develop -> main`).

**Verification Policy:** All checks (`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, browser verification) run locally through factory agents — **zero GitHub Actions workflows**.

---

## Phase 0 — Foundation & Live Shell *(Done)*
- Next.js 16 + TypeScript + Tailwind v4 + `shadcn/ui` + `motion`
- Centralized Field Notebook theme (`src/config/theme.ts`) and `next-intl` i18n catalog (`messages/en.json`)
- Supabase `iNotes` (`public.notes` + strict RLS migration), `@supabase/ssr` Email + Password `/login`, `/admin` server auth guard, Sign Out button
- Public Library (`/`), Note Reader (`/notes/[slug]`), Sketch/Technical SVG diagram toggle, `/api/health`, Vercel hosting (`https://notes.dhimxn.in`)

---

## Phase 1 — Project Folder Structure, Block & MCP Foundations *(Active)*
- Restructure App Router into `(public)` and `(admin)` route groups (with shared `noindex` metadata on `(admin)`)
- Move domain UI into `src/features/` (`notes`, `folders`, `admin`, `auth`), keeping `src/components/ui/` strictly for `shadcn/ui` primitives
- Establish foundational modules for `src/blocks/` (pure `shadcn/ui` Block Registry, simple version-free block envelope `{ id, type, props, children?, meta? }`) and `src/mcp/` (MCP 2.0 Stateless Streamable HTTP layout: `resources/`, `tools/`, `prompts/`, `auth.ts`, `server.ts`)
- Lock ADR 0002, `BLOCK_REGISTRY.md`, `ARCHITECTURE.md`, and unit tests while preserving all existing Phase 0 behavior

---

## Phase 2 — Hidden Admin Entry, Robots & Dynamic Sitemap
- Remove visible `Admin Dashboard` / `Admin` buttons from Public Library and Note Reader headers
- Add server-verified `ADMIN_ENTRY_SECRET` search trigger Server Action in Public Library search (reveals admin action only on exact match; zero secret in client JS)
- Add `src/app/robots.ts` (disallow `/admin`, `/login`, `/api/mcp`) and dynamic `src/app/sitemap.ts` (published notes and public folders from Supabase)

---

## Phase 3 — Live DB & Hierarchical Notes Folders (Series -> Chapters -> Notes)
- Add reversible `public.folders` migration (`parent_id`, `position`, `status`, strict RLS) and `folder_id` / `position` columns on `public.notes`
- Wire Public Library (`/`), Folder Browse (`/folders/[slug]`), and Note Reader (`/notes/[slug]`) to live Supabase records
- Wire Admin Dashboard (`/admin`) to live owner folders and notes with real Publish toggle and folder CRUD

---

## Phase 4 — Pure `shadcn/ui` Block Registry (Zero Markdown Parser)
- Add `blocks jsonb` column to `public.notes` and Supabase Storage bucket for uploaded `image` blocks
- Register initial eight `shadcn/ui` blocks in `src/blocks/definitions/`: `heading`, `paragraph`, `list`, `arrow_flow`, `sketch`, `image`, `callout`, `code`
- Render notes directly from `public.notes.blocks` with safe unknown-block fallback and retire legacy `src/lib/markdown/parse-note.ts`

---

## Phase 5 — MCP 2.0 Server & AI Block Authoring
- Install `mcp-handler@^2`, `@modelcontextprotocol/server@^2`, and `zod@^4`
- Expose stateless Streamable HTTP MCP endpoint at `src/app/api/mcp/route.ts` with `withMcpAuth` (`MCP_API_TOKEN`)
- Implement MCP resources (`inotes://blocks/registry`, `inotes://blocks/{type}`, `inotes://folders/tree`, `inotes://notes/{slug}`), write/read block tools, and anti-slop prompts
- Wire internal OpenRouter AI Assist to read `blockRegistry.getAiBlockCatalog()` and return validated JSON blocks for owner review

---

## Phase 6 — Admin Block Studio & Release Factory Hardening
- Visual block composer (`/admin/new` and `/admin/notes/[id]`) using each registered block's `editor` component + live preview
- Unblock Staging preview verification and add Playwright `npm run test:e2e` smoke suite across Staging and Production
- Cut Production `v1.0.0` release through the Release Factory

---

## Phase 7 (v2) — Active Recall Flashcards & Layout Blocks
- Register `flashcard` (`study` category) and nested container blocks (`columns`, `toggle` via `children`) in `src/blocks/` with zero database schema migration
- Cross-folder daily active recall deck with keyboard flip interactions
