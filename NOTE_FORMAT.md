# Note Format (`NOTE_FORMAT.md`) — Superseded

> **Status:** Superseded by [BLOCK_REGISTRY.md](BLOCK_REGISTRY.md) and [ADR 0002](docs/adr/0002-block-registry-folders-and-mcp.md).

`iNotes` transitioned from Extended Markdown (`content_md`) to a pure `shadcn/ui` **Block Registry** stored as structured JSON blocks (`public.notes.blocks`).

- Read [BLOCK_REGISTRY.md](BLOCK_REGISTRY.md) for the active block envelope, v1 block types, AI anti-slop block contract, and MCP resource/tool mapping.
- Legacy Phase 0 fixtures in `src/data/sample-notes.ts` and `src/lib/markdown/parse-note.ts` remain only until Phase 4 replaces them with registered blocks and live Supabase `blocks` reads.
