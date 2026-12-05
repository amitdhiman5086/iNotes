---
name: release-cut
description: Batch merged PRs on the staging/base branch (develop) into one versioned Release PR targeting main, with SemVer bump and grouped release notes, then hand off to /release-verify. Use for /release-cut [vX.Y.Z].
argument-hint: "[vX.Y.Z]"
---

# Release cut

Follow [`../../references/rules.md`](../../references/rules.md) when present: concise release notes (<120 words), exact PR/commit refs, and **never mention cost, tokens, or spend on GitHub**.

## 1. Load factory settings
Read `~/.config/agent-workflow/<owner>/<repo>.md`:
- `Base branch` (staging integration branch, default `develop`)
- `Production branch` (default `main`)
- `Release mode` (`semi-auto` default, or `auto`)

## 2. Check releasable delta
```bash
git fetch origin
git log origin/<Production branch>..origin/<Base branch> --oneline
```
If empty, stop with `Nothing to release.`

## 3. Compute SemVer tag
- If `$ARGUMENTS` provides `vX.Y.Z`, use it.
- Otherwise inspect commits since latest `v*` tag (or `origin/<Production branch>`):
  - `BREAKING CHANGE` or `feat!` / `fix!` → bump **major**
  - Any `feat` commit → bump **minor**
  - Otherwise → bump **patch** (starting at `v0.1.0` if no prior tag exists)

## 4. Build concise Release PR body (<120 words)
Group merged PRs (`gh pr list --state merged --base <Base branch>`) since the last release:
```markdown
<!-- release-factory -->
## Release vX.Y.Z (`<Base branch>` → `<Production branch>`)

### Features
- ...

### Fixes
- ...

### Migrations & Lessons
- Migrations: `none` (or exact `supabase/migrations/...` files)
- Lessons compounded: `none` (or links/counts)
```

## 5. Create or update Release PR
Check for an open Release PR (`gh pr list --state open --base <Production branch> --head <Base branch>` containing `<!-- release-factory -->`):
- **Exists:** update its title (`chore(release): vX.Y.Z`) and body in place.
- **None:** open `gh pr create --base <Production branch> --head <Base branch> --title "chore(release): vX.Y.Z" --body ...`, add label `release:pending`.

## 6. Hand off
Run `/release-verify` on the open Release PR. End with 1 line: `Release PR #<pr> (vX.Y.Z) cut and queued for verification.`
