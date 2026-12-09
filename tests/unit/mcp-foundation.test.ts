import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createStubClient } from "./supabase-fetch-stub";
import { createBlockRegistry, defineBlock } from "@/blocks";
import { MCP_TEMPLATE_INPUT_MAX, ROUTES } from "@/config/constants";
import { getMcpOwnerContext } from "@/lib/supabase/service";
import {
  MCP_PROMPT_NAMES,
  MCP_RESOURCE_URIS,
  MCP_SERVER_INFO,
  MCP_TOOL_NAMES,
  createInotesMcpHandler,
  createMcpResources,
  extractBearerToken,
  registerInotesMcpCapabilities,
  verifyMcpBearerToken,
  type McpPromptDescriptor,
  type McpResourceDescriptor,
  type McpToolDescriptor,
} from "@/mcp";

describe("MCP bearer auth helpers", () => {
  it("extracts bearer tokens case-insensitively and rejects malformed headers", () => {
    expect(extractBearerToken("Bearer secret-123")).toBe("secret-123");
    expect(extractBearerToken("bearer token_abc")).toBe("token_abc");
    expect(extractBearerToken("Basic abc123")).toBeNull();
    expect(extractBearerToken("Bearer ")).toBeNull();
    expect(extractBearerToken(null)).toBeNull();
  });

  it("verifies bearer tokens with timing-safe comparison", () => {
    expect(verifyMcpBearerToken("my-token", "my-token")).toBe(true);
    expect(verifyMcpBearerToken("my-token", "other-token")).toBe(false);
    expect(verifyMcpBearerToken("short", "much-longer-secret")).toBe(false);
    expect(verifyMcpBearerToken("", "my-token")).toBe(false);
    expect(verifyMcpBearerToken("my-token", undefined)).toBe(false);
  });
});

describe("MCP 2.0 capability registration", () => {
  it("declares Streamable HTTP endpoint and registers resources, tools, and prompts", async () => {
    expect(MCP_SERVER_INFO).toEqual({
      name: "inotes-mcp",
      transport: "streamable-http",
      endpoint: ROUTES.apiMcp,
    });

    const registry = createBlockRegistry([
      defineBlock<{ text: string }>({
        type: "paragraph",
        label: "Paragraph",
        category: "text",
        validateProps: (v): v is { text: string } =>
          typeof v === "object" &&
          v !== null &&
          typeof (v as { text: string }).text === "string",
        render: () => null,
        ai: {
          description: "Body paragraph",
          whenToUse: "Write author notes",
          propSchema: { type: "object", required: ["text"] },
          examples: [],
          allowedInAi: true,
        },
        toPlainText: (b) => b.props.text,
      }),
    ]);

    const resources: McpResourceDescriptor[] = [];
    const tools: McpToolDescriptor[] = [];
    const prompts: McpPromptDescriptor[] = [];

    registerInotesMcpCapabilities(
      {
        registerResource: (resource) => resources.push(resource),
        registerTool: (tool) => tools.push(tool),
        registerPrompt: (prompt) => prompts.push(prompt),
      },
      { registry }
    );

    expect(resources.map((r) => r.uri)).toContain(
      MCP_RESOURCE_URIS.blocksRegistry
    );
    expect(tools.map((t) => t.name)).toEqual(
      expect.arrayContaining([
        MCP_TOOL_NAMES.listBlocks,
        MCP_TOOL_NAMES.createNote,
        MCP_TOOL_NAMES.appendBlocks,
      ])
    );
    expect(prompts.map((p) => p.name)).toEqual(
      expect.arrayContaining([
        MCP_PROMPT_NAMES.formatRawNotes,
        MCP_PROMPT_NAMES.explainWithDiagram,
      ])
    );

    const readWriteTools = tools.filter((t) => !t.annotations.readOnlyHint);
    expect(readWriteTools.every((t) => t.requiresAuth)).toBe(true);

    const blocksResource = resources.find(
      (r) => r.uri === MCP_RESOURCE_URIS.blocksRegistry
    );
    const catalogJson = await blocksResource?.read({});
    const parsedCatalog = JSON.parse(catalogJson ?? "[]");
    expect(parsedCatalog).toHaveLength(1);
    expect(parsedCatalog[0].type).toBe("paragraph");
  });
});

function stubbedResources(
  responses: Parameters<typeof createStubClient>[0],
  registry = createBlockRegistry([paragraphBlock()])
) {
  const stub = createStubClient(responses);
  const resources = createMcpResources({
    registry,
    getSupabaseClient: async () => stub.client,
  });
  const byUri = (uri: string) => {
    const resource = resources.find((r) => r.uri === uri);
    if (!resource) throw new Error(`missing resource ${uri}`);
    return resource;
  };
  return { ...stub, byUri };
}

function paragraphBlock() {
  return defineBlock<{ text: string }>({
    type: "paragraph",
    label: "Paragraph",
    category: "text",
    validateProps: (v): v is { text: string } =>
      typeof v === "object" &&
      v !== null &&
      typeof (v as { text: string }).text === "string",
    render: () => null,
    ai: {
      description: "Body paragraph",
      whenToUse: "Write author notes",
      propSchema: { type: "object", required: ["text"] },
      examples: [],
      allowedInAi: true,
    },
    toPlainText: (b) => b.props.text,
  });
}

function publishedFolder(overrides: Record<string, unknown> = {}) {
  return {
    id: "series",
    owner_id: "o1",
    parent_id: null,
    slug: "series",
    title: "Series",
    description: null,
    position: 0,
    status: "published",
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    published_at: "2026-12-01T00:00:00Z",
    ...overrides,
  };
}

describe("MCP live resource readers", () => {
  it("reads one AI block definition by type and returns null for unknown types", async () => {
    const { byUri } = stubbedResources([]);
    const resource = byUri(MCP_RESOURCE_URIS.blockByType);

    const found = await resource.read({ type: "paragraph" });
    expect(JSON.parse(found ?? "null").type).toBe("paragraph");
    await expect(resource.read({ type: "nope" })).resolves.toBeNull();
  });

  it("reads the published folder tree", async () => {
    const folder = {
      id: "series",
      owner_id: "o1",
      parent_id: null,
      slug: "series",
      title: "Series",
      description: null,
      position: 0,
      status: "published",
      created_at: "2026-12-01T00:00:00Z",
      updated_at: "2026-12-01T00:00:00Z",
      published_at: "2026-12-01T00:00:00Z",
    };
    const { byUri, requests } = stubbedResources([
      { body: [folder, { ...folder, id: "ch", slug: "ch", parent_id: "series" }] },
    ]);

    const text = await byUri(MCP_RESOURCE_URIS.foldersTree).read({});
    const tree = JSON.parse(text ?? "[]");

    expect(tree).toHaveLength(1);
    expect(tree[0].slug).toBe("series");
    expect(tree[0].children[0].slug).toBe("ch");
    expect(requests[0].searchParams.get("status")).toBe("eq.published");
  });

  it("reads a published note with blocks by slug and returns null when missing", async () => {
    const row = {
      id: "n1",
      owner_id: "o1",
      folder_id: null,
      slug: "first-note",
      title: "First Note",
      topic: "General",
      tags: [],
      status: "published",
      position: 0,
      created_at: "2026-12-01T00:00:00Z",
      updated_at: "2026-12-01T00:00:00Z",
      published_at: "2026-12-01T00:00:00Z",
      blocks: [{ id: "b1", type: "paragraph", props: { text: "hi" } }],
    };
    const { byUri, requests } = stubbedResources([
      { body: [row] },
      { body: [] },
    ]);
    const resource = byUri(MCP_RESOURCE_URIS.noteBySlug);

    const note = JSON.parse((await resource.read({ slug: "first-note" })) ?? "null");
    expect(note.title).toBe("First Note");
    expect(note.blocks).toHaveLength(1);
    expect(requests[0].searchParams.get("slug")).toBe("eq.first-note");
    expect(requests[0].searchParams.get("status")).toBe("eq.published");

    await expect(resource.read({ slug: "missing" })).resolves.toBeNull();
  });

  it("does not serve a published note inside a draft-ancestor folder", async () => {
    const note = {
      id: "n1",
      owner_id: "o1",
      folder_id: "ch",
      slug: "hidden",
      title: "Hidden",
      topic: "General",
      tags: [],
      status: "published",
      position: 0,
      created_at: "2026-12-01T00:00:00Z",
      updated_at: "2026-12-01T00:00:00Z",
      published_at: "2026-12-01T00:00:00Z",
      blocks: [],
    };
    const { byUri } = stubbedResources([
      { body: [note] },
      { body: [publishedFolder({ id: "ch", slug: "ch", parent_id: "draft-parent" })] },
    ]);

    await expect(
      byUri(MCP_RESOURCE_URIS.noteBySlug).read({ slug: "hidden" })
    ).resolves.toBeNull();
  });

  it("rejects when Supabase is not configured", async () => {
    const resources = createMcpResources({ getSupabaseClient: async () => null });
    const folders = resources.find((r) => r.uri === MCP_RESOURCE_URIS.foldersTree);

    await expect(folders?.read({})).rejects.toThrow("not configured");
  });
});

const TOKEN = "test-mcp-token";
const MCP_URL = "http://localhost/api/mcp";

function rpc(method: string, params: unknown, id = 1) {
  return JSON.stringify({ jsonrpc: "2.0", id, method, params });
}

function post(body: string, authorization?: string) {
  return new Request(MCP_URL, {
    method: "POST",
    headers: {
      accept: "application/json, text/event-stream",
      "content-type": "application/json",
      ...(authorization ? { authorization } : {}),
    },
    body,
  });
}

const INITIALIZE = rpc("initialize", {
  protocolVersion: "2025-06-18",
  capabilities: {},
  clientInfo: { name: "test", version: "0" },
});

async function readRpc(response: Response) {
  const raw = await response.text();
  const payload = raw.startsWith("{")
    ? raw
    : (raw.split("\n").find((line) => line.startsWith("data:")) ?? "").slice(5);
  return JSON.parse(payload);
}

describe("MCP endpoint handler", () => {
  afterEach(() => vi.unstubAllEnvs());

  function handlerWith(responses: Parameters<typeof createStubClient>[0] = []) {
    const { client } = createStubClient(responses);
    return createInotesMcpHandler({
      registry: createBlockRegistry([paragraphBlock()]),
      getSupabaseClient: async () => client,
    });
  }

  it("rejects requests without a bearer token", async () => {
    vi.stubEnv("MCP_API_TOKEN", TOKEN);
    const response = await handlerWith()(post(INITIALIZE));

    expect(response.status).toBe(401);
    expect(response.headers.get("www-authenticate")).toBeTruthy();
  });

  it("rejects a wrong bearer token", async () => {
    vi.stubEnv("MCP_API_TOKEN", TOKEN);
    const response = await handlerWith()(post(INITIALIZE, "Bearer wrong"));

    expect(response.status).toBe(401);
  });

  it("fails closed when MCP_API_TOKEN is unset", async () => {
    vi.stubEnv("MCP_API_TOKEN", "");
    const response = await handlerWith()(post(INITIALIZE, `Bearer ${TOKEN}`));

    expect(response.status).toBe(401);
  });

  it("accepts the correct token and serves initialize", async () => {
    vi.stubEnv("MCP_API_TOKEN", TOKEN);
    const response = await handlerWith()(post(INITIALIZE, `Bearer ${TOKEN}`));

    expect(response.status).toBe(200);
    const body = await readRpc(response);
    expect(body.result.serverInfo.name).toBe(MCP_SERVER_INFO.name);
  });

  it("reads resources over JSON-RPC and errors on unknown notes", async () => {
    vi.stubEnv("MCP_API_TOKEN", TOKEN);
    const auth = `Bearer ${TOKEN}`;
    const handler = handlerWith([{ body: [] }]);

    const registry = await readRpc(
      await handler(
        post(rpc("resources/read", { uri: MCP_RESOURCE_URIS.blocksRegistry }), auth)
      )
    );
    expect(JSON.parse(registry.result.contents[0].text)[0].type).toBe("paragraph");

    const missing = await readRpc(
      await handler(post(rpc("resources/read", { uri: "inotes://notes/nope" }), auth))
    );
    expect(missing.error).toBeDefined();
  });

  it("rejects GET and DELETE without a token", async () => {
    vi.stubEnv("MCP_API_TOKEN", TOKEN);
    const handler = handlerWith();
    for (const method of ["GET", "DELETE"]) {
      const response = await handler(new Request(MCP_URL, { method }));
      expect(response.status).toBe(401);
    }
  });

  it("reads blocks/{type} and folders/tree over JSON-RPC", async () => {
    vi.stubEnv("MCP_API_TOKEN", TOKEN);
    const auth = `Bearer ${TOKEN}`;
    const handler = handlerWith([
      {
        body: [
          publishedFolder(),
          publishedFolder({ id: "ok", slug: "ok", parent_id: "series" }),
          publishedFolder({ id: "draft", slug: "draft", status: "draft" }),
          publishedFolder({ id: "orphan", slug: "orphan", parent_id: "draft" }),
        ],
      },
    ]);

    const block = await readRpc(
      await handler(post(rpc("resources/read", { uri: "inotes://blocks/paragraph" }), auth))
    );
    expect(JSON.parse(block.result.contents[0].text).type).toBe("paragraph");

    const tree = await readRpc(
      await handler(post(rpc("resources/read", { uri: MCP_RESOURCE_URIS.foldersTree }), auth))
    );
    const roots = JSON.parse(tree.result.contents[0].text);
    expect(roots.map((r: { slug: string }) => r.slug)).toEqual(["series"]);
    expect(roots[0].children.map((c: { slug: string }) => c.slug)).toEqual(["ok"]);
    expect(JSON.stringify(roots)).not.toContain("orphan");
  });

  it("hides upstream error messages from clients", async () => {
    vi.stubEnv("MCP_API_TOKEN", TOKEN);
    const handler = handlerWith([
      { status: 500, body: { message: "secret-db-detail" } },
    ]);
    const response = await handler(
      post(rpc("resources/read", { uri: MCP_RESOURCE_URIS.foldersTree }), `Bearer ${TOKEN}`)
    );
    const raw = JSON.stringify(await readRpc(response));
    expect(raw).toContain("error");
    expect(raw).not.toContain("secret-db-detail");
  });

  it("rejects oversized template inputs without querying", async () => {
    vi.stubEnv("MCP_API_TOKEN", TOKEN);
    const handler = handlerWith();
    const slug = "a".repeat(MCP_TEMPLATE_INPUT_MAX + 1);
    const body = await readRpc(
      await handler(
        post(rpc("resources/read", { uri: `inotes://notes/${slug}` }), `Bearer ${TOKEN}`)
      )
    );
    expect(body.error).toBeDefined();
  });

  it("advertises a stable resource_metadata origin, ignoring forwarded host", async () => {
    vi.stubEnv("MCP_API_TOKEN", TOKEN);
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://notes.example.test");
    const request = new Request(MCP_URL, {
      method: "POST",
      headers: { "x-forwarded-host": "evil.example" },
      body: INITIALIZE,
    });
    const response = await handlerWith()(request);
    const challenge = response.headers.get("www-authenticate") ?? "";
    expect(challenge).toContain("https://notes.example.test");
    expect(challenge).not.toContain("evil.example");
  });
});

const OWNER_ID = "11111111-1111-4111-8111-111111111111";

describe("MCP service-role owner context", () => {
  afterEach(() => vi.unstubAllEnvs());

  function stubServiceEnv(overrides: Record<string, string> = {}) {
    const env: Record<string, string> = {
      NEXT_PUBLIC_SUPABASE_URL: "http://supabase.test",
      SUPABASE_SERVICE_ROLE_KEY: "service-test-key",
      MCP_OWNER_ID: OWNER_ID,
      ...overrides,
    };
    for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  }

  it("returns the owner id and a client when fully configured", async () => {
    stubServiceEnv();
    const context = await getMcpOwnerContext();
    expect(context?.ownerId).toBe(OWNER_ID);
    expect(context?.client).toBeDefined();
  });

  it.each([
    "NEXT_PUBLIC_SUPABASE_URL",
    "SUPABASE_SERVICE_ROLE_KEY",
    "MCP_OWNER_ID",
  ])("fails closed when %s is missing", async (name) => {
    stubServiceEnv({ [name]: "" });
    await expect(getMcpOwnerContext()).resolves.toBeNull();
  });

  it("fails closed when the owner id is not a uuid", async () => {
    stubServiceEnv({ MCP_OWNER_ID: "not-a-uuid" });
    await expect(getMcpOwnerContext()).resolves.toBeNull();
  });

  it("is never imported from a client component", () => {
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) walk(path);
        else if (/\.(ts|tsx)$/.test(entry.name)) {
          const source = readFileSync(path, "utf8");
          if (
            /^["']use client["']/m.test(source) &&
            source.includes("@/lib/supabase/service")
          ) {
            offenders.push(path);
          }
        }
      }
    };
    walk(join(process.cwd(), "src"));
    expect(offenders).toEqual([]);
  });
});
