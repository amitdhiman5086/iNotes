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
