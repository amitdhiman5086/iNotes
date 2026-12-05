# Roadmap (`ROADMAP.md`)

`iNotes` builds one phase at a time in **Hybrid mode**: agree on each phase's design first, then create `S`/`M` GitHub issues for the PR Factory (`amit/* -> develop`) and Release Factory (`develop -> main`).

**Verification Policy:** All checks (`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, browser verification) run locally through factory agents — **zero GitHub Actions workflows**.

---

## Phase 0 — Foundation & Live Shell *(Done)*
- Next.js 16 + TypeScript + Tailwind v4 + `shadcn/ui` + `motion`
- Centralized Field Notebook theme (`src/config/theme.ts`)
- Public Library (`/`), Note Reader (`/notes/[slug]`), Sketch/Technical SVG diagram toggle, Admin preview shell (`/admin`), `/api/health`, 10 unit tests
- Supabase `iNotes` (`public.notes` + strict RLS migration), Vercel hosting (`https://notes.dhimxn.in`), Release Factory `v3.0.0`, 3 Antigravity automations

---

## Phase 1 — Live DB & Owner Auth *(Active)*
1. **Issue A (`size:M`):** `@supabase/ssr` server/browser clients, Email + Password `/login`, `/admin` server auth guard (`getUser()`), Sign Out button.
2. **Issue B (`size:M`):** Wire Public Library (`/`) & Note Reader (`/notes/[slug]`) to live Supabase `public.notes` (`status = 'published'`).
3. **Issue C (`size:S`):** Wire Admin Inventory (`/admin`) to live owner notes, real `Publish` toggle Server Action, and 1-click "Load Starter Notes" seed button.

---

## Phase 2 — Admin Studio (CRUD + Split Editor)
- `/admin/new` and `/admin/notes/[id]` routes
- Split Extended Markdown editor + live Field Notebook visual preview
- Topic/tag inputs, auto-slug generation, delete confirmation dialog (`shadcn/ui`)

---

## Phase 3 — OpenRouter Anti-Slop AI Assist
- Server-only `POST /api/ai/format` (owner session check + Zod validation + cheap/free OpenRouter model)
- Enforces `NOTE_FORMAT.md` anti-slop contract (keep author voice; generate `diagram`, `:::example`, and `:::factcheck` blocks)
- Non-destructive preview diff with explicit Accept / Discard before saving + unit tests

---

## Phase 4 — Richer Visual Notes & UX Polish
- Multi-branch/labelled SVG diagrams, code blocks with copy button, quick heading TOC jump
- Clean shareable OpenGraph cards, keyboard shortcuts (`/` search focus, `Cmd+S` save)

---

## Phase 5 — Release Factory E2E & Staging Hardening
- Unblock Staging preview verification (Vercel bypass or custom staging subdomain)
- Playwright `npm run test:e2e` smoke suite across Staging & Production
- Full Release Factory `v1.0.0` Production launch

---

## Phase 6 (v2) — Active Recall Flashcards
- Flashcard study tab per note parsed from `:::flashcard` Markdown blocks
- Cross-topic daily revision deck + keyboard flip interactions (zero schema migration needed)
