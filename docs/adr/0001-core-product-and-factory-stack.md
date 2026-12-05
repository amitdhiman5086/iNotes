# ADR 0001: Core Product and Release Factory Stack

- **Date:** 2026-12-05
- **Status:** Accepted

## Context

`iNotes` is a personal visual revision notebook (inspired by `chetannada/Namaste-AI`) that turns raw daily notes written in the owner's own voice into handwritten-style web notes and lightweight boxes-and-arrows diagrams. It also serves as a real-world testbed for an Issue-to-PR Factory and semi-automated Release Factory.

## Decisions

1. **Direct Supabase Database (no separate GitHub notes repo):** Notes, draft/published state, and owner authentication live directly in Supabase Postgres + Auth so the Admin Dashboard can create, edit, and toggle visibility from any browser without cross-repo sync complexity.
2. **Extended Markdown + Live Browser Diagrams (no static diagram images):** Notes use human-readable Markdown with fenced `diagram` blocks and `:::example` / `:::factcheck` directives (`:::flashcard` reserved for v2). Diagrams render directly in the browser as lightweight SVG/Mermaid boxes-and-arrows, keeping notes editable, searchable, and free of image-generation costs.
3. **OpenRouter API with Anti-Slop Contract:** Cheap or free OpenRouter models power the Admin "Format with AI" action strictly for fact-checking, concrete recall examples, and simple diagrams while preserving the owner's own voice.
4. **Next.js (TypeScript) + Tailwind CSS + Vercel:** Unified full-stack app with Server Components for fast public reading, protected Admin routes, and clean Vercel Preview (`develop`) -> Production (`main`) deployment parity.
5. **Semi-Auto Release Factory Topology:** Feature branches (`amit/*`) merge to `develop` via PR Factory. Merged changes batch on `develop`, run automated Staging gates (typecheck, lint, unit, Playwright E2E), open a Release PR (`develop -> main`) for human merge approval, and run automated Production smoke verification after merge.

## Consequences

- Zero sync lag between Admin edits and Public Library reads.
- Every UI and parser slice can be verified deterministically in CI and Staging before reaching `main`.
- Requires strict Supabase Row Level Security (RLS) so drafts remain private while published notes stay publicly readable.
