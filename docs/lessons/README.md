# Self-Learning Loop (`docs/lessons/`)

Every bug, `review-loop` catch, or failed release check gets logged here so future agents never make the same mistake twice.

## Entry Template

```markdown
### [YYYY-MM-DD] Short Title
- **Trigger:** (PR review finding / bug / failed E2E / release gate failure)
- **What Went Wrong:** 1–2 crisp sentences on root cause.
- **Permanent Rule:** What every agent must do instead.
- **Enforced In:** (AGENTS.md / ESLint / unit test / Playwright check / Supabase RLS)
```

---

## Lesson Log

### [2026-12-05] Wrap Dynamic `params` in `<Suspense>` Under Next.js 16 `cacheComponents`
- **Trigger:** `npm run build` failed prerendering `/notes/[slug]` (`blocking-prerender-dynamic`).
- **What Went Wrong:** `next.config.ts` enables `cacheComponents: true`, so awaiting `params` directly in the top-level page component without `<Suspense>` blocks prerendering.
- **Permanent Rule:** In dynamic App Router routes (`[slug]`, `[id]`), pass `params` into an inner async component wrapped in `<Suspense fallback={...}>`.
- **Enforced In:** `npm run build` CI gate + `src/app/notes/[slug]/page.tsx` pattern.

### [2026-12-05] Browser Check Caught Single-Word Diagram Subtitle & `==` Highlight Regex Bugs
- **Trigger:** Live browser verification of `/notes/how-rag-works`.
- **What Went Wrong:** (1) `parseDiagramNodes` stripped single-word `Answer (less guessing)` as if `Answer` were a Mermaid node ID; (2) `==[^=]+==` failed whenever highlighted text contained `=` (e.g., `==RAG = ...==`).
- **Permanent Rule:** Only strip Mermaid IDs on `[]` / `(())` / `flowchart` blocks, use lazy `.+?` for delimited inline tokens, and always inspect rendered note copy in a real browser.
- **Enforced In:** `tests/unit/parse-note.test.ts` + `src/lib/markdown/parse-note.ts` + `src/components/notes/note-reader.tsx`.

### [2026-12-05] Keep Conditional Action Slots Fixed-Width Beside State Toggles
- **Trigger:** User feedback on Admin `Publish` toggle shifting adjacent buttons.
- **What Went Wrong:** Mounting/unmounting the `View` button and letting the `draft`/`published` badge resize shifted neighboring controls horizontally under the user's pointer.
- **Permanent Rule:** Keep conditional action controls in fixed-width disabled slots and give state badges a fixed `min-w` so toggling causes 0px layout shift.
- **Enforced In:** `src/components/admin/admin-shell.tsx` + Admin browser layout-shift verification.

### [2026-12-05] Fail Closed When Staging Preview Auth Blocks Live Verification
- **Trigger:** `release-verify` on PR #5 (`v0.2.0`) against `https://i-notes-git-develop-amit-dhimans-projects.vercel.app`.
- **What Went Wrong:** Staging preview returned `HTTP/2 302` (`Protected by Vercel Authentication`), `vc curl` lacked CLI login, and share-link access was denied, preventing `/api/health` and live UI verification.
- **Permanent Rule:** Never mark `release:ready` without verified Staging `/api/health` (200) and live browser checks when UI files changed; label `needs-human` with the exact auth blocker and ensure `vc login` or `VERCEL_OIDC_TOKEN` is configured before release verification.
- **Enforced In:** `.agents/skills/release-verify/SKILL.md` + Release Factory gate.

### [2026-12-05] Enforce Visual PR Screenshots via Connected Chrome DevTools MCP
- **Trigger:** PR #7 (`feat(auth): add Supabase SSR auth, /login page, and /admin guard`) shipped without UI screenshots despite touching visual files.
- **What Went Wrong:** `review-loop` verified the UI without saving PNGs to `.screenshots/`, local runner config lacked `- Browser: chrome-devtools MCP (--autoConnect)`, and `runner` silently skipped screenshots when `Screenshot branch: not allowed`. Additionally, `chrome-devtools-mcp` defaults `--workspace` to `os.tmpdir()` (`$TMPDIR`), rejecting repo-relative screenshot/upload paths unless `$TMPDIR` is used as the staging path.
- **Permanent Rule:** Every visual PR must capture desktop (`1440px`) and mobile (`390px`) PNGs (via `$TMPDIR` into `.screenshots/` when using `chrome-devtools-mcp`) and upload them to a `<!-- runner:screenshots -->` PR comment using the owner's logged-in Chrome (`--autoConnect`, non-isolated tab) or explicitly record `Screenshots: not posted (<reason>)` in PR `## Notes`.
- **Enforced In:** `.agents/skills/review-loop/SKILL.md` + `.agents/skills/runner/SKILL.md` + local runner config (`Browser: chrome-devtools MCP (--autoConnect)`).

### [2026-12-05] Stack Dependent Issue PRs Instead of Blocking on Open Dependency PRs
- **Trigger:** Runner stalled with `"Nothing to do"` on dependent sub-issues (#10, #11) while prerequisite #9 had an open PR (#14).
- **What Went Wrong:** `runner` treated `Depends on: #9` as blocked until PR #14 merged into `develop`, leaving independent work idle instead of stacking.
- **Permanent Rule:** When an `agent-ready` issue depends on an issue with an open PR (`agent-pr-ready`), branch off the open dependency PR's head branch and open a stacked PR (`--base <dep-branch>`). In `close-out`, retarget any open stacked child PRs to the merged PR's base branch before deleting the merged branch.
- **Enforced In:** `AGENTS.md` + `.agents/skills/runner/SKILL.md` + `.agents/skills/close-out/SKILL.md` + `.agents/skills/groom/SKILL.md`.

### [2026-12-10] Call `await io()` Before Supabase Auth Under `partialPrefetching`
- **Trigger:** `next dev` logged `Route "/admin": Next.js encountered the unstable value Date.now() while prerendering` (`blocking-prerender-current-time`) on every admin route, even though all admin content already sat inside the layout's `<Suspense>`.
- **What Went Wrong:** `next.config.ts` enables `partialPrefetching`, so `cookies()` resolves during runtime prerenders instead of suspending. `supabase.auth.getUser()` then reads `Date.now()` inside `@supabase/auth-js` to check session expiry, and `<Suspense>` alone does not exclude a synchronous time read that runs after request data.
- **Permanent Rule:** Any server helper that runs a library which reads time or randomness (`Date.now()`, `Math.random()`, `crypto.randomUUID()`) after `cookies()`/`headers()` must `await io()` (from `next/cache`) before that call. `createSupabaseServerClient()` does this, so every server Supabase client only runs at request time. When the dev stack shows only "ignore-listed frames", the read is in `node_modules`: look at the libraries the route calls, not at app code.
- **Enforced In:** `src/lib/supabase/server.ts` (`createSupabaseServerClient`) + browser console check on `/admin` and `/admin/notes/[id]` in `npm run dev`.

### [2026-12-10] Long AI Assist Notes Timed Out or Lost Every Block to One Bad Block
- **Trigger:** Owner pasted ~13k characters of training notes into the Studio AI writer and got "took too long" and "blocks were not valid" errors.
- **What Went Wrong:** One model call had to write the whole note (~3k output tokens), so latency swung from 8s to 25s+ against the 30s timeout. And `parseModelBlocks` rejected the whole reply when any single block broke a prop rule (empty text, too-long heading, too many list items).
- **Permanent Rule:** Split long notes into parts (`AI_FORMAT_LIMITS.partChars`) that run in parallel, salvage valid blocks one by one instead of failing the reply, repair duplicate ids, and report dropped blocks and failed parts (with their text for a one-click retry) instead of erroring.
- **Enforced In:** `src/features/admin/ai/{split,parse,format-notes}.ts` + `tests/unit/ai-format.test.ts` (splitNotes, salvage, parallel parts, partial failure).
