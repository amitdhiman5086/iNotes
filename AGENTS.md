# AGENTS.md — `iNotes` Universal Agent Rulebook

Single source of truth for all coding agents (Antigravity, Claude Code, Codex, CI runners) working in `iNotes`.

---

## 1. Source-of-Truth Map

Read before making product, design, or architectural changes:

- [PRODUCT.md](PRODUCT.md) — Locked product truth, v1 vs v2 scope, principles.
- [ROADMAP.md](ROADMAP.md) — Locked phase roadmap and active phase breakdown.
- [BLOCK_REGISTRY.md](BLOCK_REGISTRY.md) — Pure `shadcn/ui` Block Registry contract, simple JSON block envelope, AI anti-slop contract, and MCP exposure.
- [DESIGN.md](DESIGN.md) — Visual palette, `shadcn/ui` token mapping, typography, diagram style, and micro-animations.
- [ARCHITECTURE.md](ARCHITECTURE.md) — Folder layout (`src/features/`, `src/blocks/`, `src/mcp/`), Supabase schema, hidden admin + sitemap, and MCP 2.0 flow.
- [docs/lessons/README.md](docs/lessons/README.md) — Self-learning loop ledger (mistakes turned into permanent rules).
- [docs/adr/0001-core-product-and-factory-stack.md](docs/adr/0001-core-product-and-factory-stack.md) and [docs/adr/0002-block-registry-folders-and-mcp.md](docs/adr/0002-block-registry-folders-and-mcp.md) — Architecture Decision Records.

---

## 2. Factory & Branching Contract

`iNotes` is structured for both an Issue-to-PR Factory and a semi-automated Release Factory:

1. **PR Factory (`amit/*` -> `develop`)**:
   - Every issue builds on an isolated feature branch (`amit/<short-slug>`).
   - PRs target `develop` (Staging / Vercel Preview).
   - Dependent issues whose prerequisite PR is still open (`agent-pr-ready`) build as stacked PRs off the dependency PR's head branch (`--base <dep-branch>`) and retarget to `develop` when the parent PR merges.
   - Human or `review-loop` gates every PR before merge.
2. **Release Factory (`develop` -> `main`)**:
   - Merged PRs accumulate on `develop` (Staging).
   - Release pipeline cuts a versioned Release PR (`develop` -> `main`) with changelog, runs full Staging verification (typecheck, lint, unit tests, Playwright E2E, migration check), and waits for **human merge approval**.
   - Merging to `main` triggers Production deployment plus automated Production smoke checks and rollback readiness.

---

## 3. Standard Script Contract

Once Next.js is scaffolded, `package.json` must expose and keep green:

- `npm run typecheck` — Strict TypeScript check (`tsc --noEmit`)
- `npm run lint` — Linter + formatting check
- `npm test` — Unit/integration tests (block registry, folders, MCP, auth, UI helpers)
- `npm run test:e2e` — Playwright smoke and visual tests (Staging & Production targets)
- `npm run build` — Production Next.js build

---

## 4. Self-Learning Loop (Compound Rule)

- Read [docs/lessons/README.md](docs/lessons/README.md) before starting non-trivial tasks.
- After any bug fix, `review-loop` finding, or failed CI/release check, append a short entry to `docs/lessons/README.md` with root cause and permanent guardrail. If a pattern repeats, promote it into this file or an automated check.

---

## 5. Engineering Non-Negotiables

- **Small vertical slices**: Deliver thin, working, tested increments; explain architectural choices clearly.
- **No test weakening**: Never delete, skip, or relax tests to make a gate pass.
- **Zero secrets in repo**: Never commit `.env` values, tokens, or keys; document variable names only in `.env.example`.
- **Browser verification required**: Every visual UI change must be verified in a real browser (desktop + mobile, zero console errors) before marking complete.
- **Reversible migrations**: All database changes live in timestamped files under `supabase/migrations/` with explicit rollback notes.
- **shadcn/ui First**: Always install and use `shadcn/ui` components via CLI (`npx shadcn@latest add ...`); never hand-build duplicate base UI primitives.
- **Pure Block Registry (Zero Markdown Parser)**: Register reusable note blocks in `src/blocks/` with simple keys (`id`, `type`, `props`, optional `children`, optional `meta`, no `version` key) and expose definitions via `blockRegistry.getAiBlockCatalog()` and `src/mcp/`.
- **Theme Single Source of Truth**: Keep all colors, typography, and surface tokens centralized in `src/config/theme.ts` and `shadcn/ui` CSS variables; never scatter raw hex codes in components.
- **Zero Hardcoded Strings & i18n First**: Never hardcode user-facing UI strings directly in components or pages; store all UI copy in `messages/<locale>.json` (`messages/en.json` default, wired via `next-intl` for full i18n support) and centralize shared non-UI literals (routes, keys, defaults) in `src/config/constants.ts`.
- **Server Components First (Donut/Sandwich Pattern)**: Default every page and component to a React Server Component; minimize `"use client"` by using the donut/sandwich composition pattern (pass Server Component `children`/slots through thin Client Component wrappers and push `"use client"` down to the smallest interactive leaves).
- **Purposeful Motion (Design Engineering Skills)**: Follow [DESIGN.md §7](DESIGN.md) motion contract. Before adding or changing motion, run the project skills in `.agents/skills/`: `animate` (build), `review-animations` (critique a diff), `improve-animations` / `remove-animations` (audit), `fix-layout-shift`, `mobile-native`. Broader UI taste lives in `emil-design-eng`. Cheapest tool first (CSS transition > `@starting-style` > WAAPI > `motion`); never animate keyboard-initiated or high-frequency actions.
- **Own-Product Authorship Only**: Never add third-party person names, inspiration credits, or external GitHub repo links to project docs, code, or UI copy unless explicitly required by a software license.
- **Local verification only (No GitHub Actions)**: Never add `.github/workflows/` CI files; run all verification gates locally via `runner`, `review-loop`, and `release-verify`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
