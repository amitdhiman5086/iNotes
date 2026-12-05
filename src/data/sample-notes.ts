import type { NoteStatus } from "@/lib/markdown/parse-note";

export interface SampleNoteRecord {
  id: string;
  slug: string;
  title: string;
  topic: string;
  tags: string[];
  status: NoteStatus;
  updatedAt: string;
  summary: string;
  contentMd: string;
}

export const SAMPLE_NOTES: SampleNoteRecord[] = [
  {
    id: "sample-rag-01",
    slug: "how-rag-works",
    title: "How RAG Works — My Notes",
    topic: "AI Systems",
    tags: ["rag", "embeddings", "vector-db"],
    status: "published",
    updatedAt: "2026-12-05",
    summary:
      "Retrieve real chunks first, augment the prompt, then generate grounded answers with fewer guesses.",
    contentMd: `---
title: How RAG Works — My Notes
slug: how-rag-works
topic: AI Systems
tags: [rag, embeddings, vector-db]
status: published
---

LLMs freeze what they know at training time. If I ask about my private notes or today's docs, the model starts guessing. ==RAG = Retrieve real chunks first, Augment the prompt, then Generate the answer.==

\`\`\`diagram Flow: Question to Grounded Answer
Your Query (raw question) -> Embed Text (to vector) -> Vector DB (cosine search) -> Top-K Chunks (real context) -> Prompt + LLM (grounded input) -> Answer (less guessing)
\`\`\`

## Two Phases To Remember

1. **Index time (offline):** Split my docs into small chunks, convert each chunk to an embedding vector, and save in Vector DB.
2. **Query time (live):** Embed my question, pull the Top-K closest chunks, and hand chunks + question to the LLM.

:::example
Ask: "What is our refund window?" Vector DB pulls chunk #42 ("Refunds allowed within 14 days with receipt"). LLM answers "14 days with receipt" instead of guessing 30 days.
:::

:::factcheck
Vector similarity matches *meaning*, not exact IDs or error codes. For exact terms like \`ERR_409\`, pair vector search with keyword search (hybrid search).
:::

:::flashcard
Q: What are the two phases of a RAG pipeline?
A: Offline indexing (chunk + embed + store) and live querying (embed query + retrieve Top-K + generate).
:::
`,
  },
  {
    id: "sample-kv-cache-02",
    slug: "prompt-caching-vs-kv-cache",
    title: "Prompt Caching vs KV Cache — Quick Notes",
    topic: "LLM Internals",
    tags: ["kv-cache", "latency", "inference"],
    status: "published",
    updatedAt: "2026-12-04",
    summary:
      "KV cache avoids re-computing earlier tokens inside one turn; prompt caching reuses fixed prefixes across requests.",
    contentMd: `---
title: Prompt Caching vs KV Cache — Quick Notes
slug: prompt-caching-vs-kv-cache
topic: LLM Internals
tags: [kv-cache, latency, inference]
status: published
---

When an LLM generates token 50, it should not redo matrix math for tokens 1 to 49. ==KV cache stores Key and Value tensors per layer in GPU memory== so each new token only computes attention against saved history.

\`\`\`diagram Flow: Prefix Reuse Across Requests
System Prompt (stable prefix) -> Prefix Hash (cache lookup) -> Saved KV Blocks (skip prefill) -> User Question (only new tokens) -> Faster First Token
\`\`\`

## Key Difference In Practice

- **KV Cache (single request):** Lives during one generation loop and clears when the response finishes.
- **Prompt Caching (across requests):** Keeps the shared prefix KV state warm across separate API calls so long system rules cost less.

:::example
Sending a 4,000-token coding guide + 40-token question 20 times in a row only pays full prefill cost once if the 4,000-token prefix stays identical at the top.
:::

:::factcheck
Changing even a single character near the start of the prompt invalidates the cached prefix from that point onward. Put dynamic timestamps and user input at the end.
:::
`,
  },
  {
    id: "sample-agent-evals-03",
    slug: "eval-loops-for-pr-factory",
    title: "Evals Before Auto-Merge — Draft Scratchpad",
    topic: "Agent Engineering",
    tags: ["evals", "release-factory"],
    status: "draft",
    updatedAt: "2026-12-05",
    summary:
      "Draft notes on gating autonomous PRs with deterministic checks before human release sign-off.",
    contentMd: `---
title: Evals Before Auto-Merge — Draft Scratchpad
slug: eval-loops-for-pr-factory
topic: Agent Engineering
tags: [evals, release-factory]
status: draft
---

Never trust an agent saying "all tests pass" without fresh checks.

\`\`\`diagram
Issue -> Branch + Build -> Fresh Review -> Staging E2E -> Human Release Gate
\`\`\`
`,
  },
];

export function getPublishedSampleNotes(): SampleNoteRecord[] {
  return SAMPLE_NOTES.filter((note) => note.status === "published");
}

export function getSampleNoteBySlug(slug: string): SampleNoteRecord | undefined {
  return SAMPLE_NOTES.find((note) => note.slug === slug);
}
