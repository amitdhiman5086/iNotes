# Design System (`DESIGN.md`)

Locked visual contract for `iNotes`. Built around **Field Notebook** aesthetics, **100% `shadcn/ui` theme tokens**, a single editable **`src/config/theme.ts`**, a **show-don't-tell** clarity contract (§9), purposeful motion (§7), and a built-in accessibility floor (§10).

---

## 1. Visual World & Surface Mode

- **World:** **Field Notebook** — archival graph paper, blueprint-indigo fountain-pen ink, vermilion margin accents, warm highlighter washes, and sketchy hand-drawn boxes-and-arrows diagrams.
- **Surface Modes:**
  - **Read** (`/` Public Library, `/notes/[slug]` Visual Note Reader) — calm scanability, zero clutter, fast recall.
  - **Operate** (`/admin`, `/admin/new`, `/admin/notes/[id]`) — single-page notebook canvas (blocks render as they read; click one to edit in place), slim top bar with instant Draft/Published feedback, and a docked AI writer drawer that adds blocks and fills topic/tags.
- **Surface Texture:**
  - Page ground (`--background`): subtle `24px` fine archival graph grid (`rgba(26, 39, 68, 0.065)`).
  - Reading sheets, cards, and interactive panels (`--card`): clean untextured warm paper (`#FFFDF8`) so text and diagrams stay razor-sharp.

---

## 2. Color Palette Mapped to `shadcn/ui` CSS Theme Tokens

Every color in `iNotes` is controlled through `shadcn/ui` semantic CSS custom properties in `src/app/globals.css` and mirrored in `src/config/theme.ts`. **Never scatter hardcoded hex codes inside components.**

### Core `shadcn/ui` Theme Tokens

| CSS Variable | Hex / Value | Role |
|---|---|---|
| `--background` | `#F7F5EF` | Archival paper page ground |
| `--foreground` | `#1A2744` | Primary blueprint-indigo ink |
| `--card` / `--popover` | `#FFFDF8` | Clean reading sheet & panel paper |
| `--card-foreground` / `--popover-foreground` | `#1A2744` | Primary ink on reading sheets |
| `--primary` | `#C84B31` | Vermilion margin accent (primary CTAs, active indicators) |
| `--primary-foreground` | `#FFFFFF` | High-contrast label on primary buttons |
| `--secondary` | `#F0ECE1` | Warm archival secondary surface |
| `--secondary-foreground` | `#1A2744` | Ink on secondary controls |
| `--muted` | `#F0ECE1` | Subtle container wash |
| `--muted-foreground` | `#46536E` | Muted slate-indigo metadata ink (≥ 4.5:1 contrast) |
| `--accent` | `#F5E6A3` | Warm highlighter wash (inline emphasis, subtle highlights) |
| `--accent-foreground` | `#1A2744` | Ink over highlighter |
| `--destructive` | `#B91C1C` | Delete / error actions |
| `--destructive-foreground` | `#FFFFFF` | Label on destructive actions |
| `--border` / `--input` | `#D8D2C3` | Warm hairline dividers and input borders |
| `--ring` | `#C84B31` | Keyboard `:focus-visible` outline |

### Domain `iNotes` Tokens

| CSS Variable | Hex / Value | Role |
|---|---|---|
| `--inotes-secondary-ink` | `#274C9B` | Diagram arrows and Fact-Check headings |
| `--inotes-fact-bg` | `#EEF2FA` | `:::factcheck` block fill |
| `--inotes-fact-border` | `#B9C8E8` | `:::factcheck` 1px border |
| `--inotes-example-bg` | `#FDF8E6` | `:::example` block fill |
| `--inotes-example-border` | `#E5D28D` | `:::example` 1px border |
| `--inotes-grid-line` | `rgba(26, 39, 68, 0.065)` | 24px background graph-grid lines |

---

## 3. Single Editable Theme Contract (`src/config/theme.ts`)

`src/config/theme.ts` acts as the single human-editable control file for:
- Complete palette token values (synced 1-to-1 with `src/app/globals.css` shadcn tokens)
- Typography bindings (`hand`, `body`, `mono`)
- Default surface texture (`grid` | `dot` | `ruled` | `plain`)
- Default diagram stroke style (`sketch` | `technical`)

Changing the app's visual palette later requires updating `src/config/theme.ts` and the `:root` block in `src/app/globals.css` — never hunting through component files.

---

## 4. Typography

Loaded via `next/font/google` and wired to Tailwind CSS variables:

- **Handwritten Display & Diagram Labels:** `Caveat` (`500`, `600`, `700`) — note titles, section headings, callout headers, and SVG diagram nodes.
- **Study Body & UI Controls:** `Atkinson Hyperlegible` (`400`, `700`) — long-form study notes, bullets, buttons, forms, navigation.
- **Technical / Code / Markdown Editor:** `JetBrains Mono` (`400`, `500`) — inline code, slugs, raw Markdown editor, hex/config values.
- **Measure & Rhythm:** Cap prose width at `65–72ch`, generous vertical breathing room, more space above headings than below.

---

## 5. Component Architecture — `shadcn/ui` Mandatory

- **Install, don't hand-roll:** Every base UI primitive MUST be installed via `npx shadcn@latest add <component>` into `src/components/ui/` (e.g., `button`, `input`, `textarea`, `tabs`, `badge`, `switch`, `dialog`, `sheet`, `select`, `dropdown-menu`, `sonner`, `skeleton`, `separator`, `card`, `label`).
- **No duplicate primitives:** Never create custom base buttons, inputs, modals, toggles, or toast systems from scratch.
- **Composition:** Feature components under `src/features/` and registered blocks under `src/blocks/` compose `shadcn/ui` primitives using semantic Tailwind classes (`bg-card`, `text-foreground`, `border-border`, `bg-primary`, `text-muted-foreground`).
- **Server-First Composition (Donut/Sandwich Pattern):** Keep shells and static presentation as Server Components; isolate `"use client"` to thin interactive leaves passing Server `children`/slots.
- **Centralized Copy & i18n:** Pull all UI labels, placeholders, empty states, and toasts from `messages/<locale>.json` via `next-intl` and shared literals from `src/config/constants.ts`.

---

## 6. Live Sketchy Diagrams (`sketch` Mode)

- Diagrams render directly in the browser as responsive inline SVG (using hand-drawn organic paths / `roughjs` or crisp sketchy SVG primitives) — **never static raster images**.
- Visual style: `Caveat` node labels, `--inotes-secondary-ink` (`#274C9B`) directional arrows, `--foreground` standard boxes, `--primary` (`#C84B31`) + `--inotes-example-bg` focal nodes.
- Responsive layout: Keep node rows compact (max 3 nodes wide on desktop/mobile serpentine layout or clean auto-wrap) so mobile (`390px`) stays legible with zero horizontal overflow.

---

## 7. Motion Contract

Motion confirms, orients, or bridges. It never decorates a study screen. Project skills in `.agents/skills/` are the working bar: `animate` to build, `review-animations` to critique a diff, `improve-animations` / `remove-animations` to audit, `choreograph` for sequences, `fix-layout-shift` and `mobile-native` for polish.

### 7.1 Gate before any motion

| How often the owner or a reader sees it | Rule |
|---|---|
| 100+ times a day (keyboard shortcuts, block select/deselect, typing, filter by keyboard) | **No animation.** Instant state change. |
| Tens of times a day (hover, list filter, tag pill, block reorder) | Near-imperceptible (`≤150ms`, opacity/color only) or nothing |
| Occasional (popover, dialog, sheet, AI drawer, toast, flashcard flip) | Standard animation |
| Rare (first publish, empty-state first note, series completed) | The only place for delight |

Every animation names one purpose: **feedback**, **spatial consistency**, **state indication**, or **preventing a jarring change**. No purpose, no motion.

### 7.2 Tokens (single source: `src/config/theme.ts` + `globals.css`)

| Token | Value | Use |
|---|---|---|
| `--ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | Enter / exit, press feedback, popovers |
| `--ease-in-out` | `cubic-bezier(0.77, 0, 0.175, 1)` | Things moving or morphing on screen (reorder, flip) |
| `--ease-drawer` | `cubic-bezier(0.32, 0.72, 0, 1)` | Sheets and the AI drawer |
| `--dur-press` | `120ms` | Button `:active` `scale(0.97)` |
| `--dur-fast` | `160ms` | Tooltips, small popovers, color/opacity |
| `--dur-base` | `220ms` | Dropdowns, selects, inline panels |
| `--dur-sheet` | `320ms` | Dialogs, sheets, drawer (exit ~20% faster than enter) |

Never use `ease-in` on UI. Never `transition: all`. Never enter from `scale(0)` (start at `scale(0.95)` + `opacity: 0`). Popovers scale from their trigger (`transform-origin` = trigger side); dialogs stay centered. Animate only `transform`, `opacity`, `clip-path`, `filter`.

### 7.3 Tool choice — cheapest that works

CSS transition → CSS `@starting-style` → WAAPI → `motion`. Use `motion` only for exit animations, layout (`layoutId`), springs, and gestures. Do not ship JS for a fade.

### 7.4 Reduced motion and touch

- `prefers-reduced-motion: reduce` removes **movement** (translate, scale, flip, layout) and keeps short **opacity/color** fades so state changes stay legible. Do not zero every transition globally.
- Gate hover effects behind `@media (hover: hover) and (pointer: fine)`.
- No `-webkit-tap-highlight-color` flashes; set it to `transparent` and give a real `:active` state.

### 7.5 Loading skeletons

- Every route `<Suspense>` fallback is a skeleton with the shape and size of the content it replaces. Never a text-only "Loading…" line.
- Build from `Skeleton` (`src/components/ui/skeleton.tsx`) and `SkeletonText` (`src/components/loading-region.tsx`). Text bars take the full line-height of the text they replace; item counts and gaps match the real list (`fix-layout-shift` CATALOG, "Skeletons").
- Pulse is opacity only, starts after `300ms` so fast loads never flicker, and stops under `prefers-reduced-motion: reduce`.
- Wrap each fallback in `LoadingRegion`: `role="status"` with the route's `loading` string as visually hidden text; skeleton shapes are `aria-hidden`.

---

## 8. Craft Floor Non-Negotiables

- Body and muted text contrast ≥ `4.5:1`; large headings ≥ `3:1`.
- **Zero** eyebrows/kickers above headings.
- **Zero** emojis as UI icons — use `lucide-react` icons at consistent stroke weight (`1.75`).
- **Zero** nested cards inside cards.
- **Zero** thick colored `border-left` stripes (`> 1px`) on callouts or alerts — use clean `1px` full borders and subtle surface fills.
- Theme browser surfaces (`::selection`, `:focus-visible`, custom scrollbars) from the Field Notebook palette.

---

## 9. Show, Don't Tell — Clarity Contract

The UI should explain itself at a glance. A diagram, an icon, or a state change beats a sentence.

- **Copy budget:** page title ≤ 4 words; button label ≤ 2 words; helper text only when an action is destructive or irreversible; no subtitle that repeats the title. Empty states = one illustration-style sketch, one line (≤ 8 words), one action.
- **Icon + short label** for primary actions; **icon-only + tooltip + `aria-label`** for repeated row actions (copy link, view, edit). Collapse three or more row actions into one overflow menu.
- **Status as shape, not words:** Draft/Published as a dot + pill; save state as an icon that changes (pencil → spinner → check) with an `aria-live` text twin.
- **One surface per screen:** no stack of bordered cards for every section. Group with spacing and hairlines; reserve the card for the reading sheet and genuinely interactive objects.
- **Visual-first entry points:** series show a color tab + note count + progress; note rows show the first diagram as a thumbnail when present.
- **No developer jargon in UI:** no "SVG", "slice", "block JSON", "inventory", "roadmap" labels on owner or reader screens.
- **Progressive disclosure:** advanced props (style, caption, slug, SEO) live behind a popover or inspector, never inline by default.

---

## 10. Accessibility Contract

Accessibility is part of the visual system, not a follow-up.

- **Keyboard:** every action reachable by keyboard in a logical order; visible `:focus-visible` ring (`--ring`, 2px, 2px offset); `Esc` closes any overlay and returns focus to its trigger; block canvas supports arrow-key block navigation, `Enter` to edit, `Esc` to leave.
- **Skip link** to main content on every route; one `<h1>` per page; headings never skip levels; landmarks `header`, `nav`, `main`, `aside` used correctly.
- **Names:** every icon-only control has an `aria-label` from `messages/en.json`; toggles expose `aria-pressed` or `role="switch"` + `aria-checked`.
- **Live regions:** save status, publish toggles, copy-link, and AI results announce through a polite `aria-live` region; errors use `role="alert"`.
- **Targets:** touch targets ≥ `44×44px` on mobile (≥ `24×24px` desktop with spacing); inputs ≥ `16px` font on mobile to stop iOS zoom.
- **Contrast:** body/muted text ≥ `4.5:1`; diagram labels ≥ `4.5:1` against node fill; never color alone for meaning (Draft vs Published also differ by shape/text).
- **Diagrams:** each SVG has `role="img"` + `aria-labelledby` title and a visually hidden ordered list of the flow steps.
- **Motion:** follow §7.4.

---

## 11. Surface Blueprints

The target shape of each screen. Issues under the UI Rethink epic build toward these.

### Library (`/`) — "The Desk"
- One line of identity, not a header card: wordmark + one-sentence promise in `Caveat`.
- **Continue** strip first: the last opened note (stored locally) as a wide index card.
- **Series as notebook spines:** color tab, title, note count, and a thin progress line; horizontal scroll on mobile so notes stay above the fold.
- **Notes as index cards:** title, series dot, up to two tags, relative date, and the first diagram as a thumbnail when present.
- Search is a single quiet field with `/` to focus; filter pills sit under it with no extra card.

### Reader (`/notes/[slug]`) — "Study Mode"
- Slim sticky bar: back arrow, series name, a 2px reading-progress line, icon-only share.
- Margin rail (desktop ≥ 1024px): section headings as a mini table of contents with the current section marked.
- **Recall toggle:** one switch that hides flashcard answers and highlighted key lines so the note becomes a self-quiz.
- Diagrams go full sheet width; on mobile they stack vertically and open full-screen on tap with pinch-zoom.
- Note ends with **next / previous in series** cards, never a dead end.
- Sketch/Technical toggle becomes an icon segmented control inside the diagram, not page chrome.

### Studio (`/admin/new`, `/admin/notes/[id]`) — "The Canvas"
- The canvas always looks like the published note. Text blocks edit in place; selecting a block never swaps it for a form.
- Structured props (diagram nodes, flashcard sides, columns) edit in a right **inspector sheet** with a live block beside it; diagram node labels also edit directly on the diagram.
- `/` opens an insert menu with block icons and one-word names; drag handle + `Alt+↑/↓` reorder.
- Top bar keeps three things: back, save-state icon, Publish switch. Everything else lives in a `…` menu or the AI drawer.

### Admin (`/admin`) — "The Drawer"
- One list of notes grouped by series; row = status dot, title, updated time, one overflow menu.
- Publish is the only inline control. Edit is the row click.
- Folders manage inline in the same view (no separate tab). No developer roadmap tab.

---

## 12. Brand Mark

- **Mark:** an ink-drop "i" — vermilion dot (`--primary`), paper-cream stem (`--card`), highlighter recall loop (`--accent`) on a blueprint-indigo squircle (`--foreground`) with a faint vermilion margin line.
- **In app:** always render `src/components/brand/logo-mark.tsx` (token-driven inline SVG). Never paste raster logos into components.
- **Generated assets:** `src/app/icon.svg`, `src/app/favicon.ico`, `src/app/apple-icon.png`, `src/app/opengraph-image.png`, `src/app/twitter-image.png`, `public/brand/logo.svg`, `public/icons/icon-{192,512}.png`, `public/icons/icon-maskable-512.png`, wired through `src/app/manifest.ts` and root `metadata`.
- **README art:** `docs/assets/readme/` (light + dark SVGs). SVG animations must keep a visible base state so static renderers never show blank art.
- **Clear space:** at least 25% of the mark's width on every side; minimum size 16px (favicon variant drops the grid).
