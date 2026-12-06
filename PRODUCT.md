# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (TypeScript), Tailwind CSS, `shadcn/ui`, Supabase (Postgres + Auth + Storage), OpenRouter API, Model Context Protocol (MCP 2.0), deployed on Vercel

## Users

Primary user is the solo owner: a daily learner capturing structured study notes in their own words for fast revision and recall. Secondary audience is anyone reading published notes via the public library, series folders, or shared links.

## Product Purpose

Personal visual revision notebook turning raw daily study notes written in the owner's own voice into live web visual notes built from reusable `shadcn/ui` blocks (handwritten-style typography, live SVG arrow flows, sketches, callouts, code snippets, and images).

## Positioning

Anti-AI-slop visual revision notebook powered by a pure Block Registry and MCP 2.0 server. Unlike AI summarizers that overwrite human notes with generic prose, `iNotes` preserves the owner's own voice while allowing AI agents and MCP tools to read registered block definitions and populate structured visual blocks cleanly.

## Operating Context

Daily learning capture happens in a hidden, owner-only Admin Dashboard (revealed via a server-verified secret search trigger, protected by Supabase Auth, and excluded from search indexing), organized into Series -> Chapters -> Notes folders, paired with a public SEO-indexed library (`sitemap.xml`). Built also as a real-world testbed for an Issue-to-PR plus semi-automated Release Factory (`amit/*` -> `develop` staging -> human-merged Release PR to `main` -> automated production smoke check).

## Capabilities and Constraints

- **v1 scope**: Clean feature/block/MCP project structure, hidden owner Admin entry with `robots.txt` and dynamic `sitemap.xml`, hierarchical notes folders (Series -> Chapters -> Notes), pure `shadcn/ui` Block Registry (`public.notes.blocks` jsonb with zero Markdown parser), and stateless MCP 2.0 server (`/api/mcp`) + OpenRouter AI Assist reading live block definitions.
- **v2 (deferred)**: Active recall `flashcard` study mode and nested layout blocks registered directly in `src/blocks/` with zero database schema migration.
- **Constraints**: Online database and media storage directly in Supabase (no separate GitHub notes repository to sync); diagrams render live in the browser as SVG from block JSON; zero secrets committed to the repository.

## Evidence on Hand

Phase 0 live shell deployed on Vercel with Supabase Postgres + Auth, Field Notebook theme, and local fixture notes prior to Phases 1–5 rollout.

## Product Principles

1. Author's voice first — AI assists using registered blocks and never replaces human phrasing.
2. Recall speed over visual noise — simple arrow flows, sketches, and concrete callouts beat dense walls of text.
3. Structured blocks over raw Markdown — every visual block stays typed, styled with `shadcn/ui`, searchable, and discoverable by AI via MCP.
4. Thin verified slices — every phase is small, testable, and Release-Factory ready.
