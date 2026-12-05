---
name: release-ship
description: Post-merge Production verification and GitHub Release publisher. Confirms Production URL health and smoke checks after a Release PR merges to main, tags the release, or triggers release:rollback with instant revert steps on failure. Use for /release-ship [PR number].
argument-hint: "[PR number]"
---

# Release ship

Follow [`../../references/rules.md`](../../references/rules.md) when present: concise facts, exact URLs/SHAs, and **never mention cost, tokens, or spend on GitHub**.

## 1. Find newly merged Release PR
Locate merged `<!-- release-factory -->` PRs targeting `<Production branch>` (`gh pr list --state merged --base <Production branch>`) not yet stamped with `<!-- release-ship:v... -->` (or inspect `$ARGUMENTS`). Extract target version `vX.Y.Z` and merge commit SHA.

If none found, stop with `No unshipped releases.`

## 2. Production smoke verification
Load `Production URL` and `Smoke checks` from `~/.config/agent-workflow/<owner>/<repo>.md`:
1. Poll `Production URL` `/api/health` until HTTP `200` with `"status":"ok"` (bounded short retries while deploy finishes).
2. Run configured `Smoke checks` against `Production URL` (core public read routes HTTP 200, Playwright smoke if configured, 0 console errors).

## 3. Ship or Rollback
- **Smoke Passed:**
  1. Create annotated tag & GitHub Release if not yet present:
     ```bash
     gh release create vX.Y.Z --target <merge-sha> --title "vX.Y.Z" --notes "<Release PR summary>"
     ```
  2. Swap label `release:ready` → `release:shipped` on the Release PR and comment once:
     `<!-- release-ship:vX.Y.Z --> ✅ Shipped vX.Y.Z to production. Health & smoke checks passed.`
  3. Run `/compound` if any release-cycle lessons remain unlogged.

- **Smoke Failed:**
  1. Swap label → `release:rollback` and `needs-human`.
  2. Comment exact failing check output plus copy-pasteable rollback commands:
     ```bash
     git revert -m 1 <merge-sha>
     ```
     plus platform instant rollback note (e.g. promote previous production deployment in Vercel).
  3. After rollback stabilizes, run `/compound` to record the incident rule.
