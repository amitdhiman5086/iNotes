---
name: workflow-setup
description: Guided, agent-agnostic setup of the PR Factory and Release Factory workflow across Claude Code, Antigravity, Codex, OpenCode, Cursor, and Gemini CLI. Checks tools, installs skills or native plugin, creates labels, saves versioned local config, and sets up schedules. Safe to re-run. Use for /workflow-setup, "set up the workflow", "onboard me".
---

# Workflow setup

Follow `../../references/rules.md` when present: ask in small batches, inspect tools/files before asking, **never create shared repo/GitHub items without confirmation**, and **never ask for, print, or store secret values**.

Locate the workflow root two levels above this skill (`realpath`), and read `VERSION` + `manifest.json`.

## Local config file (per person & repo, never committed)
Path: `~/.config/agent-workflow/<owner>/<repo>.md`

```markdown
# Release Factory: <owner>/<repo>

## Runner
- Workflow version: 3.0.0
- Role: <grooming | full | release-factory>
- Agent: <claude | antigravity | codex | opencode | cursor | gemini>
- Owner: <github-login>
- Base branch: <develop>
- Production branch: <main>
- Branch prefix: <prefix/>
- Install: <cmd>
- Checks: <cmd1, cmd2>
- UI preview: <config/host:port or none>
- Screenshot branch: not allowed
- Staging URL: <https://staging-url or none>
- Production URL: <https://prod-url or none>
- Smoke checks: <npm run test:e2e or health check>
- Release mode: semi-auto
- Lessons path: docs/lessons/README.md
- Model map: default
- Routine versions: groom 3.0.0, runner 3.0.0, release 3.0.0
```
*(For `grooming`, keep only base keys; for `full`, omit release-only keys unless adopting `release-factory`.)*

---

## Phase 1: Preflight tools & active agent
Detect the running coding agent (`claude`, `antigravity`, `codex`, `opencode`, `cursor`, `gemini`) and verify `git --version`, `gh --version`, `gh auth status`, and project runtime (`node`, `python`, `go`, etc. if needed). Ask the user to run `gh auth login` if unauthenticated.

## Phase 2: Role & repositories
Ask:
1. **Role**: `grooming` (`coreSkills`), `full` (adds `fullSkills` PR Factory), or `release-factory` (adds `releaseSkills`: `compound`, `release-cut`, `release-verify`, `release-ship`).
2. **GitHub login**: propose `gh api user --jq .login`.
3. **Target repo(s)**: propose current repo (`gh repo view --json nameWithOwner`) and verify write access (`gh api repos/<owner>/<name> --jq .permissions.push`).

## Phase 3: Universal skill installation
Offer the cleanest option for the detected agent (paths in `manifest.json`):

| Mode | How it installs |
|---|---|
| **Native plugin / CLI** *(recommended where supported)* | Antigravity: `agy plugin install <workflow-path>` · Claude Code: `/plugin install` · Gemini CLI: `gemini extensions install <workflow-path>` · Any of 70+ agents: `npx skills add <workflow-path>` |
| **Personal symlinks** *(auto-updates on `git pull`)* | Symlink each selected `skills/<name>` into `~/.claude/skills/`, `~/.gemini/config/skills/` (Antigravity), `~/.agents/skills/` (Codex), `~/.config/opencode/skills/` (OpenCode), `~/.cursor/skills/`, or `~/.gemini/skills/` |
| **Shared in-repo** *(team + cloud routines)* | Copy into `<repo>/.agents/skills/` + `<repo>/.agents/references/rules.md` (and `<repo>/.claude/skills/` + `<repo>/.claude/references/rules.md` if Claude cloud routines run) + stamp `.workflow-version` with `VERSION`, on a branch/PR after confirmation |

Skip skills already linked to the target path and report what was added.

## Phase 4: GitHub labels (single source in `manifest.json`)
Check `gh label list --limit 300`, show missing labels from `manifest.json` (11 PR Factory labels plus 5 Release Factory labels: `release:pending`, `release:verifying`, `release:ready`, `release:shipped`, `release:rollback`), confirm once, and create missing ones.

## Phase 5: Local config & runner settings
For `grooming`, write `~/.config/agent-workflow/<owner>/<repo>.md` with the base metadata (`Workflow version`, `Role: grooming`, `Agent`, `Owner`, `Routine versions`). For `full` or `release-factory`, run `runner` setup steps (base branch, install/checks, branch prefix, UI preview, screenshot branch, optional `Model map` overrides), plus release keys (`Production branch`, `Staging URL`, `Production URL`, `Smoke checks`, `Release mode`, `Lessons path`) for `release-factory`, stamped with `Workflow version` from `VERSION`.

## Phase 6: Cloud/CI environment variables (`full` / `release-factory` role)
Read variable **names only** from `.env.example` / `AGENTS.md` / `CLAUDE.md` / `GEMINI.md` (never values). Tell the user which variable names to set in their cloud routine or CI runner environment, and which checks/UI steps skip without them.

## Phase 7: Schedules (App Routines or CLI Cron / CI)
1. **Groom** (hourly, **1 per repo** — skip if a teammate already runs it): fill `routines/groom.md`.
2. **Runner** (every 15m, **1 per `full` / `release-factory` developer**): fill `routines/runner.md` with `~/.config/agent-workflow/<owner>/<repo>.md` (or inline config for cloud runners).
3. **Release** (daily or on-demand, **1 per repo** for `release-factory` role): fill `routines/release.md` with Staging/Production URLs and smoke checks.
- In apps with built-in schedulers (Claude Code routines, Antigravity `/schedule`), offer to register or print the prompt.
- For Codex, OpenCode, Gemini CLI, or headless servers, provide the ready-to-use cron / GitHub Actions command (`claude -p`, `codex exec`, `opencode run`, or `gemini -p` feeding the routine prompt).

## Phase 8: Optional smoke test & summary
Offer a quick end-to-end test on 1 tiny issue (`/capture` → `/groom` → `agent-ready` → `/runner` → `/close-out` → `/release-cut`), then print a compact checklist of everything configured.
