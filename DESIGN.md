# Design System (`DESIGN.md`)

Locked visual contract for `iNotes`. Built around **Field Notebook** aesthetics, **100% `shadcn/ui` theme tokens**, a single editable **`src/config/theme.ts`**, and purposeful `Operate` / `Read` micro-animations.

---

## 1. Visual World & Surface Mode

- **World:** **Field Notebook** — archival graph paper, blueprint-indigo fountain-pen ink, vermilion margin accents, warm highlighter washes, and sketchy hand-drawn boxes-and-arrows diagrams.
- **Surface Modes:**
  - **Read** (`/` Public Library, `/notes/[slug]` Visual Note Reader) — calm scanability, zero clutter, fast recall.
  - **Operate** (`/admin`, `/admin/new`, `/admin/notes/[id]`) — crisp split editor, instant Draft/Published feedback, clear OpenRouter Assist diffs.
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

## 7. Micro-Animations Contract

Purposeful, quiet motion suited to an `Operate` + `Read` study notebook:

- **Stack:** `motion` (MIT) + CSS transitions, with no flashy marketing/hero animations on study screens.
- **Guidance:** `/impeccable animate` contract (`100–300ms`, natural deceleration, `prefers-reduced-motion`).
- **Timing & Easing:**
  - `100–150ms` — immediate tactile feedback (copy share link checkmark, Draft/Published switch state, save toast, active topic/tag pill indicator via `layoutId`).
  - `150–300ms` — routine state transitions (OpenRouter Assist suggestion panel reveal, split preview swap, mobile sheet/drawer).
  - Easing: `cubic-bezier(0.16, 1, 0.3, 1)` — crisp deceleration, no cartoonish bounce.
- **Accessibility:** Honor `prefers-reduced-motion: reduce` across every transition — replace spatial motion with gentle opacity/color shifts while keeping state confirmation legible.

---

## 8. Craft Floor Non-Negotiables

- Body and muted text contrast ≥ `4.5:1`; large headings ≥ `3:1`.
- **Zero** eyebrows/kickers above headings.
- **Zero** emojis as UI icons — use `lucide-react` icons at consistent stroke weight (`1.75`).
- **Zero** nested cards inside cards.
- **Zero** thick colored `border-left` stripes (`> 1px`) on callouts or alerts — use clean `1px` full borders and subtle surface fills.
- Theme browser surfaces (`::selection`, `:focus-visible`, custom scrollbars) from the Field Notebook palette.
