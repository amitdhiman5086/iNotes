# Architecture (`ARCHITECTURE.md`)

Blueprint for `iNotes` v1: clean, modular Next.js App Router + Supabase + OpenRouter architecture designed to be easy to learn and ready for both the PR Factory (`amit/* -> develop`) and Release Factory (`develop -> main`).

---

## 1. Repository & `src/` Layout

```text
iNotes/
├── AGENTS.md                       # Universal agent rulebook
├── CLAUDE.md                       # Thin pointer to AGENTS.md & canonical docs
├── PRODUCT.md                      # Locked product scope & principles
├── DESIGN.md                       # Locked Field Notebook + shadcn/ui + motion contract
├── ARCHITECTURE.md                 # This file
├── NOTE_FORMAT.md                  # Extended Markdown spec & anti-slop AI contract
├── docs/
│   ├── adr/                        # Architecture Decision Records
│   ├── lessons/                    # Self-learning loop ledger
│   └── design-explorer.html        # Reference taste explorer
├── supabase/
│   └── migrations/                 # Timestamped SQL migrations with rollback notes
├── messages/
│   └── en.json                     # Default i18n message catalog (next-intl; drop-in ready for es.json, etc.)
├── tests/
│   ├── unit/                       # Parser, OpenRouter guards, helpers (Vitest)
│   └── e2e/                        # Playwright smoke checks (Staging & Production)
├── .env.example                    # Required env var names only (zero secrets)
└── src/
    ├── app/
    │   ├── layout.tsx              # Fonts (Caveat, Atkinson Hyperlegible, JetBrains Mono) + Toaster + NextIntlClientProvider
    │   ├── globals.css             # shadcn/ui CSS tokens synced with src/config/theme.ts
    │   ├── page.tsx                # Public Library (published notes, topic/tag filter, search)
    │   ├── notes/[slug]/page.tsx   # Public Visual Handwritten Note + Live Diagrams
    │   ├── login/page.tsx          # Owner login (Supabase Auth)
    │   ├── admin/
    │   │   ├── layout.tsx          # Server auth guard (redirects unauthenticated -> /login)
    │   │   ├── page.tsx            # Admin Dashboard (all notes, Draft/Published switch, copy link)
    │   │   ├── new/page.tsx        # Create note
    │   │   └── notes/[id]/page.tsx # Split Extended Markdown editor + live preview + OpenRouter Assist
    │   └── api/
    │       ├── health/route.ts     # GET /api/health -> { status: "ok", version }
    │       └── ai/format/route.ts  # POST /api/ai/format -> owner-only OpenRouter Assist
    ├── components/
    │   ├── ui/                     # Strictly shadcn/ui CLI-installed primitives
    │   ├── notes/                  # ExtendedMarkdownView, SketchDiagram, CalloutBlock
    │   └── admin/                  # NoteEditorSplit, OpenRouterAssistPanel, PublishToggle
    ├── config/
    │   ├── theme.ts                # Single editable theme & design token config
    │   └── constants.ts            # Shared routes, storage/query keys, and app-wide constants
    ├── i18n/
    │   └── request.ts              # next-intl server request locale & message loader
    └── lib/
        ├── supabase/               # browser.ts, server.ts, auth.ts
        ├── markdown/               # Extended Markdown parser & diagram AST extractor
        └── openrouter/             # Client, anti-slop system prompt, response sanitizer
```

### Component & i18n Boundaries

- **Server-First Donut/Sandwich Composition:** Keep pages, layouts, data fetchers, and static presentation as React Server Components. Push `"use client"` down to the smallest interactive leaves (filters, toggles, copy buttons, forms) and pass Server Component `children`/slots into Client wrappers when state wraps server-rendered content.
- **Centralized i18n & Constants:** Read all user-facing UI strings from `messages/<locale>.json` via `next-intl` (`getTranslations` on server, `useTranslations` on client leaves) and import shared non-UI literals (routes, defaults, query keys) from `src/config/constants.ts`.

---

## 2. Database Schema (Supabase Postgres + RLS)

All schema changes live in timestamped SQL files under `supabase/migrations/` with explicit rollback comments.

### Table: `public.notes`

```sql
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  slug text not null unique,
  title text not null,
  topic text not null default 'General',
  tags text[] not null default '{}',
  content_md text not null,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create index notes_status_published_idx on public.notes (status, published_at desc);
create index notes_slug_idx on public.notes (slug);
```

### Auth & Row Level Security (RLS)

- **Single-Owner Auth:** Disable public signups in Supabase Auth. Only the owner account exists for `/login` and `/admin`.
- **RLS Enabled on `public.notes`:**
  - `anon` + `authenticated` (`SELECT`): allowed **only** when `status = 'published'`.
  - `authenticated` owner (`auth.uid() = owner_id`): full `SELECT`, `INSERT`, `UPDATE`, `DELETE` across both drafts and published notes.
- Next.js middleware (`src/middleware.ts`) refreshes Supabase sessions and redirects unauthenticated `/admin/*` requests to `/login`.

---

## 3. OpenRouter Server Flow (`POST /api/ai/format`)

1. **Auth Gate:** Verify authenticated owner Supabase session; return `401` if missing.
2. **Input Validation (Zod):** Accept `{ title: string, rawMarkdown: string, mode?: "assist" | "diagram" | "factcheck" }`.
3. **Server-Only OpenRouter Call:** Uses `OPENROUTER_API_KEY` and configurable `OPENROUTER_MODEL` (defaulting to a cheap/free model). Never expose the API key to the browser.
4. **Anti-Slop Contract:** Injects the rules from [NOTE_FORMAT.md](NOTE_FORMAT.md) (preserve owner voice, reject AI filler, return valid Extended Markdown with optional `diagram`, `:::example`, and `:::factcheck` blocks).
5. **Non-Destructive Preview:** Returns `{ formattedMarkdown, model }` to the Admin UI without writing to Supabase directly — the owner inspects and clicks **Save** explicitly.

---

## 4. Environment Variables (`.env.example` Names Only)

Never commit real values. Document only variable names in `.env.example`:

- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase publishable anon key
- `OPENROUTER_API_KEY` — Server-only OpenRouter API key
- `OPENROUTER_MODEL` — Configurable OpenRouter model ID (e.g., cheap or free tier model)
- `NEXT_PUBLIC_APP_URL` — Canonical app origin (used for share links and E2E base URL)

---

## 5. Release Factory Verification Seams

Built directly into the app from Slice 1 so CI, Staging, and Production smoke checks are deterministic:

- **Health Endpoint:** `GET /api/health` returns `200 OK` with `{ status: "ok", version }` for automated post-deploy Production smoke tests.
- **Unit Tests (`npm test`):** Cover Extended Markdown parsing (`diagram`, `:::example`, `:::factcheck`, reserved `:::flashcard`), slug generation, and OpenRouter prompt/response sanitization.
- **Playwright E2E Smoke Suite (`npm run test:e2e`, `tests/e2e/smoke.spec.ts`):**
  1. `GET /api/health` returns `200` with `status: "ok"`.
  2. Public Library `/` loads with zero console errors.
  3. Published note `/notes/[slug]` renders handwritten heading, body copy, and live `<svg>` boxes-and-arrows diagram without horizontal overflow.
  4. Unauthenticated `/admin` redirects cleanly to `/login`.

---

## 6. Vertical Build Slices (PR Factory Roadmap)

Each slice maps cleanly to a small GitHub issue and PR (`amit/* -> develop`):

1. **Slice 1 — App Scaffold & Field Notebook Shell:** Next.js (TS), Tailwind, `shadcn/ui` init, `src/config/theme.ts`, `/api/health`, Public Library & Note Reader shell rendered with a local fixture note.
2. **Slice 2 — Extended Markdown Parser & Sketchy Diagram Engine:** Parse `diagram`, `:::example`, `:::factcheck` (preserving v2 `:::flashcard`), render responsive hand-drawn SVG boxes-and-arrows, full unit tests.
3. **Slice 3 — Supabase Schema, RLS & Owner Auth:** Timestamped SQL migration, RLS policies, `/login`, protected `/admin` middleware, live DB reads on `/` and `/notes/[slug]`.
4. **Slice 4 — Admin Dashboard CRUD & Micro-Animations:** Create/edit/delete notes, Draft/Published switch, split Markdown editor + live preview, copy share link, purposeful `motion` tactile micro-animations.
5. **Slice 5 — OpenRouter Anti-Slop Assist & Release Gates:** `POST /api/ai/format`, Admin Assist preview/apply flow, Playwright E2E smoke suite (`tests/e2e/smoke.spec.ts`), and local factory verification gates.
