# Block Registry (`BLOCK_REGISTRY.md`)

Canonical specification for the `iNotes` block system, database block envelope, AI block contract, and MCP exposure.

---

## 1. Core Principle: Zero Markdown Parser

`iNotes` renders every note directly from registered `shadcn/ui` blocks in `src/blocks/`.

- Do not add a Markdown parser or HTML string renderer for note content.
- Register each reusable block once in `src/blocks/definitions/`.
- Render note blocks directly through the registry using `shadcn/ui` primitives and `src/config/theme.ts` tokens.
- Keep unknown block types safe with a non-crashing fallback component.

---

## 2. Database Block Envelope (`public.notes.blocks`)

Each note stores an ordered JSON array (`jsonb`) of simple, human-readable block objects with no `version` key:

```json
{
  "id": "blk_01",
  "type": "arrow_flow",
  "props": {
    "caption": "RAG Pipeline",
    "styleMode": "sketch",
    "nodes": [
      { "label": "Your Query" },
      { "label": "Embed Text" },
      { "label": "Vector DB" },
      { "label": "Grounded Answer" }
    ]
  },
  "children": [],
  "meta": {
    "author": "human"
  }
}
```

### Allowed Envelope Keys
- `id` (`string`, required): unique block identifier for reorder, block-level AI updates, and deep links.
- `type` (`string`, required): registered block key in `src/blocks/registry.ts`.
- `props` (`object`, required): validated payload for the block type.
- `children` (`BlockInstance[]`, optional): nested blocks for container layouts (`columns`, `toggle`); see Nesting Rules.
- `meta` (`object`, optional): extensible metadata such as `author` (`"human" | "ai"`), `collapsed`, or `tags`.

---

## 3. Registry Entry Contract (`src/blocks/types.ts`)

Every block definition in `src/blocks/definitions/` provides:

- `type`: unique string key (snake_case).
- `label`: human-readable block name.
- `category`: `"text" | "visual" | "callout" | "media" | "study"`.
- `supportsChildren`: optional boolean for container blocks.
- `validateProps`: runtime type guard (backed by Zod in Phase 4).
- `render`: React component for the public Note Reader.
- `editor`: React component for the Admin Block Studio, rendered as `<editor block onChange />` (hooks allowed). It is controlled and calls `onChange` only with props the block's Zod schema accepts, so studio state is always valid. Owner saves keep an existing `meta.author` (AI-inserted blocks stay `"ai"`) and default a missing author to `"human"`; MCP and AI writes always stamp `"ai"`.
- `ai`: machine-readable definition (`description`, `whenToUse`, `whenNotToUse`, `propSchema`, `examples`, `allowedInAi`).
- `toPlainText`: plain-text extractor for search, SEO descriptions, and future RAG search.

---

## 4. Initial v1 Block Catalog (Phase 4)

| Type | Category | Purpose |
|---|---|---|
| `heading` | `text` | Section titles (`level: 1 \| 2 \| 3`, handwritten `Caveat` styling) |
| `paragraph` | `text` | Author voice body paragraphs with structured inline emphasis spans |
| `list` | `text` | Ordered or unordered recall steps |
| `arrow_flow` | `visual` | Live SVG boxes-and-arrows flow (`sketch` and `technical` styles) |
| `sketch` | `visual` | Freeform hand-drawn SVG diagram or annotated box layout |
| `image` | `media` | Uploaded image from Supabase Storage (or verified URL) with caption and alt text |
| `callout` | `callout` | Visual callout variants (`example`, `factcheck`, `tip`, `warning`) |
| `code` | `text` | Monospace code snippet with language label and copy button |

### Study and Container Blocks

| Type | Category | Purpose |
|---|---|---|
| `flashcard` | `study` | Q/A active recall card (`front`, `back` spans); flips with a keyboard-reachable `aria-pressed` button, swaps faces instantly under `prefers-reduced-motion` |
| `toggle` | `text` | Collapsible section (`summary`), closed by default; children stay in the HTML |
| `columns` | `visual` | Responsive grid (`count: 2 \| 3`); each child is one cell and cells stack on mobile |

### Nesting Rules
- `toggle` and `columns` set `supportsChildren`; children hold **leaf blocks only**, never another container.
- Depth is limited by `BLOCK_NESTING.maxDepth` (2: top level plus one child level) and a parent holds at most `BLOCK_NESTING.childrenMax` children (both in `src/config/constants.ts`). Writes that exceed either fail as `envelope`.
- A container inside a container fails validation with `nestedContainer`; `children` on a leaf type fails with `childrenNotSupported`.
- Children count toward `NOTE_LIMITS.blocksMax`. `BlockRenderer` ignores stored children past `maxDepth`.

---

## 5. AI Anti-Slop Contract & MCP Exposure

Both internal AI Assist and external MCP clients read the live catalog from `blockRegistry.getAiBlockCatalog()`:

1. **Preserve the author's voice**: Keep original wording and mental models intact. Fix only clear typos.
2. **Reject AI filler**: Never insert filler phrases (`delve`, `tapestry`, `leverage`, `unlock`, `revolutionize`, padded intros, or generic conclusions).
3. **Use only registered blocks**: Every generated block must match a `type` and `propSchema` from `getAiBlockCatalog()`.
4. **Expose via MCP 2.0 (`src/mcp/`)**:
   - Resource `inotes://blocks/registry` returns the full AI block catalog JSON.
   - Resource `inotes://blocks/{type}` returns one block definition with schema and examples.
   - Tools (`list_blocks`, `get_block_definition`, `list_folders`, `create_folder`, `create_note`, `append_blocks`, `update_block`, `reorder_blocks`, `publish_note`) validate every block through the registry (`validateBlocksForWrite`) before writing to Supabase, and scope every write to the configured owner.
5. **Internal AI Assist** (`POST /api/ai/format`): validates model output through `validateBlocksForWrite` and returns preview blocks only; it never saves.
