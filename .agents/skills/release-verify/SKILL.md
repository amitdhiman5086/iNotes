---
name: release-verify
description: Run full Staging verification on the open Release PR before human merge approval: build/test checks, test-integrity guard, migration safety check, and Staging smoke/browser checks. Updates labels to release:ready or needs-human. Use for /release-verify [PR number].
argument-hint: "[PR number]"
---

# Release verify

Follow [`../../references/rules.md`](../../references/rules.md) when present: prove every check from real output, and **never mention cost, tokens, or spend on GitHub**.

## 1. Locate Release PR
Find the open `<!-- release-factory -->` PR targeting `<Production branch>` (or `$ARGUMENTS`), check out `<Base branch>` cleanly, and swap label `release:pending` → `release:verifying`.

## 2. Deterministic local / CI checks
Load `Install` and `Checks` from `~/.config/agent-workflow/<owner>/<repo>.md` (default: `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`). Run each and record exact pass/fail output.

## 3. Guardrails (hard gates)
1. **Test Integrity Guard:** Inspect `git diff origin/<Production branch>...origin/<Base branch> -- tests/ '**/*.test.*' '**/*.spec.*'`. Fail immediately if existing assertions or test cases were deleted, `.skip`ped, or weakened without an approved issue ruling.
2. **Migration Safety Guard:** Inspect `supabase/migrations/` (or DB migration paths) in the diff. Verify timestamped filenames + rollback notes, and flag destructive SQL (`DROP TABLE`, `DROP COLUMN`, `ALTER ... TYPE`) explicitly for human review.

## 4. Staging live verification
Run `Smoke checks` from config against `Staging URL` (e.g., `npm run test:e2e`, `/api/health` HTTP 200). When UI files changed in the release diff, verify Staging in a real browser (desktop + mobile, 0 console errors, 0 horizontal overflow).

## 5. Gate decision
- **All passed:**
  - Swap label `release:verifying` → `release:ready`.
  - Comment concise verification summary on Release PR (`<!-- release-verify -->`: checks passed, test-integrity OK, migrations status, staging smoke OK).
  - If `Release mode: semi-auto` (default), stop and wait for **human merge approval** into `<Production branch>`.
- **Any check failed:**
  - Swap label `release:verifying` → `needs-human`.
  - Comment exact failing gate + error lines on Release PR.
  - Run `/compound` to log the root cause before stopping.
