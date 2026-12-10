<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/banner-dark.svg">
  <img alt="iNotes — your own notes, drawn as visual pages you actually remember" src="docs/assets/readme/banner-light.svg" width="100%">
</picture>

<br/>

<a href="https://notes.dhimxn.in"><img alt="Open the live library" src="https://img.shields.io/badge/Open_the_live_library-C84B31?style=for-the-badge&logoColor=white"></a>&nbsp;&nbsp;<a href="#-run-it-in-60-seconds"><img alt="Run it locally" src="https://img.shields.io/badge/Run_it_locally-1A2744?style=for-the-badge"></a>

<br/><br/>

<img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-1A2744?style=flat-square&logo=nextdotjs&logoColor=white">
<img alt="React 19" src="https://img.shields.io/badge/React-19-274C9B?style=flat-square&logo=react&logoColor=white">
<img alt="Supabase" src="https://img.shields.io/badge/Supabase-Postgres_%2B_Auth-3E8E5E?style=flat-square&logo=supabase&logoColor=white">
<img alt="MCP 2.0" src="https://img.shields.io/badge/MCP-2.0-C84B31?style=flat-square">
<img alt="shadcn/ui" src="https://img.shields.io/badge/shadcn%2Fui-blocks-46536E?style=flat-square">
<img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind-4-274C9B?style=flat-square&logo=tailwindcss&logoColor=white">

<br/><br/>

**Write it messy. Read it as a picture. Remember it for good.**

<sub><a href="#-how-it-works">How it works</a> · <a href="#-see-it">See it</a> · <a href="#-eleven-blocks-zero-markdown">Blocks</a> · <a href="#-agents-speak-inotes">MCP</a> · <a href="#-run-it-in-60-seconds">Run it</a> · <a href="#-whats-next">Roadmap</a></sub>

</div>

<br/>

## ✦ Why iNotes

You learn something today. You write it down. A week later, it's a wall of text you never open again.

AI summarizers make it worse: they swap your voice for generic prose, and the thing you understood becomes something you merely read.

**iNotes keeps your words** and turns them into a page your memory can hold: hand-drawn flows, highlighted key lines, callouts, and flashcards. AI only fills typed blocks. It never rewrites you.

<br/>

## ✦ How it works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/flow-dark.svg">
  <img alt="Write raw notes, structure them into typed blocks, see them as a live sketch, recall them as a quiz" src="docs/assets/readme/flow-light.svg" width="100%">
</picture>

<br/>

## ✦ See it

<p align="center">
  <img alt="A note in the iNotes reader on desktop and mobile: highlighted key line, live sketch diagram, and recall card" src="docs/assets/readme/showcase.jpg" width="100%">
</p>

<table>
<tr>
<td width="33%" valign="top">

**✍️ Your voice, kept**<br/>
<sub>Notes render in your own phrasing. Handwritten headings, highlighter on the line that matters.</sub>

</td>
<td width="33%" valign="top">

**🧭 Diagrams that draw live**<br/>
<sub>Boxes-and-arrows flows render as crisp SVG in the browser, sketchy or technical, from plain JSON.</sub>

</td>
<td width="33%" valign="top">

**🧠 Recall, not reread**<br/>
<sub>Flashcards and toggles turn any note into a quick self-quiz. Organized as Series → Chapters → Notes.</sub>

</td>
</tr>
</table>

<br/>

## ✦ Eleven blocks. Zero Markdown.

Every note is a list of typed, validated blocks from one registry. Humans compose them in the studio. Agents discover them over MCP.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/blocks-dark.svg">
  <img alt="Block registry: heading, paragraph, list, arrow_flow, sketch, image, callout, code, flashcard, toggle, columns, and your own block" src="docs/assets/readme/blocks-light.svg" width="100%">
</picture>

```jsonc
// One block. No version key, no parser, no surprises.
{
  "id": "b7",
  "type": "arrow_flow",
  "props": {
    "caption": "Flow: question to grounded answer",
    "nodes": [
      { "label": "Query", "sub": "your question" },
      { "label": "Vector DB", "sub": "top-k chunks" },
      { "label": "Answer", "sub": "grounded" }
    ]
  }
}
```

<sub>Add a block once in <code>src/blocks/definitions/</code> and it shows up in the renderer, the studio, the AI prompt, and MCP. Contract: <a href="BLOCK_REGISTRY.md">BLOCK_REGISTRY.md</a>.</sub>

<br/>

## ✦ Agents speak iNotes

A stateless **MCP 2.0** server at `/api/mcp` lets any MCP client read the block catalog and write structured notes, without ever touching your prose style.

| | |
|---|---|
| **Resources** | `inotes://blocks/registry` · `inotes://blocks/{type}` · `inotes://folders/tree` · `inotes://notes/{slug}` |
| **Read tools** | `list_blocks` · `get_block_definition` · `list_folders` · `note_by_slug` |
| **Write tools** | `create_note` · `append_blocks` · `update_block` · `reorder_blocks` · `create_folder` · `publish_note` |
| **Prompts** | `format_raw_notes` · `explain_with_diagram` |

```jsonc
// Any MCP client config
{
  "mcpServers": {
    "inotes": {
      "url": "https://<your-domain>/api/mcp",
      "headers": { "Authorization": "Bearer <MCP_API_TOKEN>" }
    }
  }
}
```

<br/>

## ✦ Run it in 60 seconds

```bash
git clone https://github.com/amitdhiman5086/iNotes.git
```

```bash
cd iNotes && npm install && cp .env.example .env.local
```

```bash
npm run dev
```

<sub>Fill <code>.env.local</code> with your Supabase project URL and anon key, then apply <code>supabase/migrations/</code>. AI Assist needs <code>OPENROUTER_API_KEY</code>. MCP writes need <code>MCP_API_TOKEN</code>, <code>SUPABASE_SERVICE_ROLE_KEY</code>, and <code>MCP_OWNER_ID</code>.</sub>

<details>
<summary><b>Quality gates</b></summary>

| Command | Checks |
|---|---|
| `npm run typecheck` | Strict TypeScript |
| `npm run lint` | ESLint |
| `npm test` | Vitest: blocks, folders, MCP, auth, studio |
| `npm run test:e2e` | Playwright smoke, desktop + mobile |
| `npm run build` | Production build |

</details>

<details>
<summary><b>Project map</b></summary>

```
src/
├─ app/            (public) library + reader · (admin) studio · api/mcp · api/ai
├─ blocks/         registry, definitions, editors, renderer
├─ features/       notes · folders · admin · auth
├─ mcp/            resources · tools · prompts · auth
└─ config/         theme.ts (single theme source) · constants.ts
```

| Doc | What it locks |
|---|---|
| [PRODUCT.md](PRODUCT.md) | Scope and principles |
| [DESIGN.md](DESIGN.md) | Field Notebook tokens, motion, clarity, accessibility |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Folders, Supabase schema, MCP flow |
| [BLOCK_REGISTRY.md](BLOCK_REGISTRY.md) | Block envelope and AI contract |
| [AGENTS.md](AGENTS.md) | Engineering rules and release flow |

</details>

<br/>

## ✦ Principles

1. **Author's voice first.** AI fills blocks. It never replaces your phrasing.
2. **Recall speed over visual noise.** One arrow flow beats three paragraphs.
3. **Structured blocks over raw Markdown.** Typed, validated, discoverable.
4. **Accessible by default.** Keyboard first, reduced-motion aware, ≥ 4.5:1 contrast.

<br/>

## ✦ What's next

The **UI Rethink** epic ([#55](https://github.com/amitdhiman5086/iNotes/issues/55)) makes every screen explain itself at a glance: a library that feels like a desk, a reader with a recall mode, and a studio where you edit the picture, not a form.

<br/>

<div align="center">

<img src="docs/assets/readme/logo.svg" width="56" alt="iNotes logo">

<sub>Built in ink, one thin slice at a time.</sub>

</div>
