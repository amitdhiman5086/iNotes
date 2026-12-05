---
name: compound
description: Self-learning loop that turns PR review-loop findings, /agent-improve fixes, CI failures, and release gate failures into permanent rules in the repo's lessons ledger and AGENTS.md so agents never repeat the same mistake. Use for /compound, /compound <PR or issue>.
argument-hint: "[PR or issue number]"
---

# Compound

Follow [`../../references/rules.md`](../../references/rules.md) when present: concise entries, exact identifiers, and **never mention cost, tokens, or spend on GitHub**.

## 1. Read project memory
1. Load `~/.config/agent-workflow/<owner>/<repo>.md` (read `Lessons path`, default `docs/lessons/README.md`, and `Base branch`).
2. Read the repo's `Lessons path` and `AGENTS.md` (fallback `CLAUDE.md`, `GEMINI.md`) to avoid duplicating existing rules.

## 2. Inspect trigger source
Collect only concrete, verified root causes from `$ARGUMENTS` (or the active run's artifacts/PR):
- Merged PR `review-loop` `must-fix` findings or `/agent-improve` collaborator corrections.
- Failed CI, `release-verify`, or `release-ship` smoke checks.

Filter out trivial one-offs (typos, formatting nits). Keep only reusable engineering, UX, security, or release guardrails. If nothing reusable happened, stop with `No durable lesson to record.`

## 3. Append lesson entry
Append under `## Lesson Log` in `Lessons path`:

```markdown
### [YYYY-MM-DD] Short Title
- **Trigger:** PR #<n> / release gate / smoke check
- **What Went Wrong:** 1–2 crisp sentences on exact root cause.
- **Permanent Rule:** What every agent must do instead.
- **Enforced In:** (AGENTS.md / ESLint / unit test / Playwright check / RLS)
```

## 4. Promote recurring patterns
- Scan `Lessons path` for the same root-cause pattern appearing 2+ times.
- When repeated, add a 1-line guardrail under `AGENTS.md` (or propose a deterministic lint/test check).

## 5. Persist safely
- **Never push directly to `main` (`Production branch`).**
- Commit on the active working/release branch when inside a build/release flow, or open a tiny `docs(lessons): <short-slug>` PR targeting `Base branch` (`develop`).
- Report 1 line: `Compounded <count> lesson(s) into <Lessons path>.`
