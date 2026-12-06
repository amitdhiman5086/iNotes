# ADR 0002: Pure Block Registry, Hierarchical Folders, Hidden Admin, and MCP 2.0

- **Date:** 2026-12-06
- **Status:** Accepted
- **Supersedes:** ADR 0001 Decision 2 (Extended Markdown storage)

## Context

`iNotes` needs a scalable foundation for four core capabilities:
1. A feature-oriented project layout (`src/app/(public)`, `src/app/(admin)`, `src/features/`, `src/blocks/`, `src/mcp/`).
2. A hidden owner entry point plus clean search engine rules (`robots.ts` and dynamic `sitemap.ts`).
3. Hierarchical note organization (Series -> Chapters -> Notes) without fragile nested note URLs.
4. A pure `shadcn/ui` Block Registry stored as JSON in Postgres and exposed to AI agents over Model Context Protocol (MCP 2.0).

## Decisions

1. **Feature-First Folder Layout:** Keep `src/app/` as thin route entrypoints grouped into `(public)` and `(admin)`. Place domain code under `src/features/`, registered UI blocks under `src/blocks/`, and MCP capabilities under `src/mcp/`. Keep `src/components/ui/` strictly for CLI-installed `shadcn/ui` primitives.
2. **Hidden Admin Entry and SEO Boundaries:** Remove public admin links from the Library and Note Reader headers. Verify the owner search trigger (`ADMIN_ENTRY_SECRET`) inside a Server Action so browser code never exposes the secret. Apply `robots: { index: false, follow: false }` in `src/app/(admin)/layout.tsx`, disallow `/admin`, `/login`, and `/api/mcp` in `src/app/robots.ts`, and build `src/app/sitemap.ts` from published Supabase records.
3. **Self-Referencing Folders Table:** Store Series and Chapters in one `public.folders` table (`parent_id`, `position`, `status`) and attach an optional `folder_id` foreign key to `public.notes`. Keep canonical public note URLs at `/notes/[slug]` so folder moves never break shared links or `sitemap.xml`.
4. **Pure `shadcn/ui` Block Registry (Zero Markdown Parser):** Replace Extended Markdown parsing (`content_md`) with a typed `shadcn/ui` Block Registry in `src/blocks/`. Store an ordered array of simple JSON blocks in `public.notes.blocks` (`jsonb`) with keys `{ id, type, props, children?, meta? }` and no `version` key. Each registry entry declares its validation schema, React renderer, optional editor view, AI guide, and `toPlainText` extractor.
5. **Stateless MCP 2.0 Server (`src/mcp/` + `/api/mcp`):** Align the MCP server layout with the MCP 2.0 (2026-07-28) Stateless Streamable HTTP specification using `mcp-handler` v2 and `@modelcontextprotocol/server` v2. Separate `src/mcp/resources/`, `src/mcp/tools/`, `src/mcp/prompts/`, `src/mcp/auth.ts`, and `src/mcp/server.ts` from the thin Next.js handler at `src/app/api/mcp/route.ts`. Protect write operations with owner bearer token authentication (`MCP_API_TOKEN`).

## Consequences

- Adding a new visual block (or v2 flashcards) requires one registration file in `src/blocks/` and zero database migrations.
- AI agents and external MCP clients read the live block registry directly instead of relying on hardcoded prompt prose.
- Phase 1 establishes the folder boundaries and foundational contracts while preserving the existing Phase 0 reading UI until Phase 4 completes the switch from `content_md` to `blocks`.
