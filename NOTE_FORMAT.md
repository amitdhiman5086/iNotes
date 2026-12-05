# Note Format (`NOTE_FORMAT.md`)

`iNotes` stores every note as **Extended Markdown** in Supabase so notes stay human-readable, editable, searchable, and version-free across v1 (Visual Notes + Diagrams) and v2 (Flashcards).

---

## 1. Document Anatomy

### Optional YAML Frontmatter
```yaml
---
title: How RAG Works
slug: how-rag-works
topic: AI Systems
tags: [rag, embeddings, llm]
status: draft # draft | published
---
```

### Standard Markdown (Author's Voice)
- Headings (`#`, `##`, `###`), bullet lists, numbered steps, bold emphasis, inline code, and links.
- Represents the owner's own phrasing and mental model. AI tools must never rewrite this prose into generic essay paragraphs.

### Live Diagram Block (`diagram`)
Fenced `diagram` blocks render in the browser as lightweight boxes-and-arrows diagrams (never static raster images).

**Simple linear/branch arrow syntax (preferred for fast notes):**
```diagram
Your Query -> Embed Text -> Vector DB Search -> Top-K Chunks -> Prompt + LLM -> Grounded Answer
```

**Or structured Mermaid `flowchart` when branches are needed:**
```diagram
flowchart LR
  Q[Your Query] --> E[Embed Text]
  E --> V[(Vector DB)]
  V --> C[Top-K Chunks]
  C --> L[Prompt + LLM]
  L --> A[Grounded Answer]
```

### Recall Callout Directives

- **`:::example`** — Short concrete example that anchors recall.
- **`:::factcheck`** — Subtle verification note flagging factual corrections, edge cases, or missing nuance without overwriting the author's original sentences.

### Reserved for v2: Flashcards (`:::flashcard`)
The v1 parser recognizes and cleanly hides (or stores untouched) `:::flashcard` blocks so notes written today support v2 recall mode with zero database migration:

```markdown
:::flashcard
Q: Why do we retrieve Top-K chunks instead of stuffing the whole database into the prompt?
A: Context windows are finite, expensive, and noisy — Top-K keeps only relevant facts.
:::
```

---

## 2. OpenRouter Anti-Slop Prompt Contract

When the Admin Dashboard runs **"Format with AI"** via OpenRouter (using cheap or free models), the system prompt enforces these strict rules:

1. **Preserve the author's voice**: Keep original wording, shorthand, and structure intact. Fix only obvious typos if needed.
2. **Banned AI slop**: Never introduce filler or cliché phrasing (`delve`, `tapestry`, `in today's fast-paced world`, `leverage`, `unlock`, `revolutionize`, padded intros, or generic summary conclusions).
3. **Allowed additions only**:
   - At most 1–2 concise `:::factcheck` blocks if a technical claim is inaccurate or missing a critical caveat.
   - 1–2 concrete `:::example` blocks using real numbers, code, or everyday analogies.
   - 1–2 `diagram` blocks with short node labels (2–4 words per box) and clear directional arrows.
4. **Return valid Extended Markdown**: No conversational preamble or trailing commentary.

---

## 3. Complete Sample Note

```markdown
---
title: How RAG Works
slug: how-rag-works
topic: AI Systems
tags: [rag, embeddings, vector-db]
status: published
---

# How RAG Works — My Notes

LLMs freeze their knowledge at training time. If I ask about my private docs or today's data, the model guesses (hallucinates).

RAG = **Retrieve** real chunks first, **Augment** the prompt, then **Generate** the answer.

```diagram
Your Query -> Embed -> Vector DB -> Top-K Chunks -> Prompt + LLM -> Grounded Answer
```

## Two Phases To Remember

1. **Index time (offline):** Split docs into chunks -> turn each chunk into a vector -> save in Vector DB.
2. **Query time (live):** Turn my question into a vector -> find closest chunks -> feed chunks + question to LLM.

:::example
Ask: "What is our refund window?"
Vector DB pulls chunk #42 ("Refunds allowed within 14 days with receipt").
LLM reads chunk #42 and answers "14 days with receipt" instead of guessing 30 days.
:::

:::factcheck
Embedding similarity (cosine distance) finds *meaning*, not exact keywords. For exact IDs or error codes, pair vector search with keyword search (hybrid search).
:::

:::flashcard
Q: What are the two phases of a RAG pipeline?
A: Offline indexing (chunk + embed + store) and live querying (embed query + retrieve Top-K + generate).
:::
```
