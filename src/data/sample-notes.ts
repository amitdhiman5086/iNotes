import type { BlockInstance } from "@/blocks/types";
import type { NoteStatus } from "@/features/notes/types";

export interface SampleNoteRecord {
  id: string;
  slug: string;
  title: string;
  topic: string;
  tags: string[];
  status: NoteStatus;
  updatedAt: string;
  summary: string;
  blocks: BlockInstance[];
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
    blocks: [
      {
        id: "blk_rag_1",
        type: "paragraph",
        props: {
          text: [
            {
              text: "LLMs freeze what they know at training time. If I ask about my private notes or today's docs, the model starts guessing. ",
            },
            {
              text: "RAG = Retrieve real chunks first, Augment the prompt, then Generate the answer.",
              emphasis: "highlight",
            },
          ],
        },
      },
      {
        id: "blk_rag_2",
        type: "arrow_flow",
        props: {
          caption: "Flow: Question to Grounded Answer",
          nodes: [
            { label: "Your Query", sub: "raw question" },
            { label: "Embed Text", sub: "to vector" },
            { label: "Vector DB", sub: "cosine search" },
            { label: "Top-K Chunks", sub: "real context" },
            { label: "Prompt + LLM", sub: "grounded input" },
            { label: "Answer", sub: "less guessing" },
          ],
        },
      },
      {
        id: "blk_rag_3",
        type: "heading",
        props: { text: "Two Phases To Remember", level: 1 },
      },
      {
        id: "blk_rag_4",
        type: "list",
        props: {
          ordered: true,
          items: [
            [
              { text: "Index time (offline):", emphasis: "bold" },
              {
                text: " Split my docs into small chunks, convert each chunk to an embedding vector, and save in Vector DB.",
              },
            ],
            [
              { text: "Query time (live):", emphasis: "bold" },
              {
                text: " Embed my question, pull the Top-K closest chunks, and hand chunks + question to the LLM.",
              },
            ],
          ],
        },
      },
      {
        id: "blk_rag_5",
        type: "callout",
        props: {
          variant: "example",
          text: [
            {
              text: 'Ask: "What is our refund window?" Vector DB pulls chunk #42 ("Refunds allowed within 14 days with receipt"). LLM answers "14 days with receipt" instead of guessing 30 days.',
            },
          ],
        },
      },
      {
        id: "blk_rag_6",
        type: "callout",
        props: {
          variant: "factcheck",
          text: [
            { text: "Vector similarity matches " },
            { text: "meaning", emphasis: "italic" },
            { text: ", not exact IDs or error codes. For exact terms like " },
            { text: "ERR_409", emphasis: "code" },
            {
              text: ", pair vector search with keyword search (hybrid search).",
            },
          ],
        },
      },
      {
        id: "blk_rag_7",
        type: "flashcard",
        props: {
          front: [{ text: "What are the two phases of a RAG pipeline?" }],
          back: [
            { text: "Index time", emphasis: "bold" },
            { text: " (chunk, embed, store) and " },
            { text: "query time", emphasis: "bold" },
            { text: " (embed the question, fetch Top-K chunks, answer with the LLM)." },
          ],
        },
      },
    ],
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
    blocks: [
      {
        id: "blk_kv_1",
        type: "paragraph",
        props: {
          text: [
            {
              text: "When an LLM generates token 50, it should not redo matrix math for tokens 1 to 49. ",
            },
            {
              text: "KV cache stores Key and Value tensors per layer in GPU memory",
              emphasis: "highlight",
            },
            {
              text: " so each new token only computes attention against saved history.",
            },
          ],
        },
      },
      {
        id: "blk_kv_2",
        type: "arrow_flow",
        props: {
          caption: "Flow: Prefix Reuse Across Requests",
          nodes: [
            { label: "System Prompt", sub: "stable prefix" },
            { label: "Prefix Hash", sub: "cache lookup" },
            { label: "Saved KV Blocks", sub: "skip prefill" },
            { label: "User Question", sub: "only new tokens" },
            { label: "Faster First Token" },
          ],
        },
      },
      {
        id: "blk_kv_3",
        type: "heading",
        props: { text: "Key Difference In Practice", level: 1 },
      },
      {
        id: "blk_kv_4",
        type: "list",
        props: {
          ordered: false,
          items: [
            [
              { text: "KV Cache (single request):", emphasis: "bold" },
              {
                text: " Lives during one generation loop and clears when the response finishes.",
              },
            ],
            [
              { text: "Prompt Caching (across requests):", emphasis: "bold" },
              {
                text: " Keeps the shared prefix KV state warm across separate API calls so long system rules cost less.",
              },
            ],
          ],
        },
      },
      {
        id: "blk_kv_5",
        type: "callout",
        props: {
          variant: "example",
          text: [
            {
              text: "Sending a 4,000-token coding guide + 40-token question 20 times in a row only pays full prefill cost once if the 4,000-token prefix stays identical at the top.",
            },
          ],
        },
      },
      {
        id: "blk_kv_6",
        type: "callout",
        props: {
          variant: "factcheck",
          text: [
            {
              text: "Changing even a single character near the start of the prompt invalidates the cached prefix from that point onward. Put dynamic timestamps and user input at the end.",
            },
          ],
        },
      },
    ],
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
    blocks: [
      {
        id: "blk_evals_1",
        type: "paragraph",
        props: {
          text: [
            {
              text: 'Never trust an agent saying "all tests pass" without fresh checks.',
            },
          ],
        },
      },
      {
        id: "blk_evals_2",
        type: "arrow_flow",
        props: {
          nodes: [
            { label: "Issue" },
            { label: "Branch + Build" },
            { label: "Fresh Review" },
            { label: "Staging E2E" },
            { label: "Human Release Gate" },
          ],
        },
      },
    ],
  },
];

export function getPublishedSampleNotes(): SampleNoteRecord[] {
  return SAMPLE_NOTES.filter((note) => note.status === "published");
}

export function getSampleNoteBySlug(
  slug: string,
): SampleNoteRecord | undefined {
  return SAMPLE_NOTES.find((note) => note.slug === slug);
}
