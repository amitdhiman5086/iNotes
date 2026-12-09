import {
  ProtocolError,
  ProtocolErrorCode,
  ResourceNotFoundError,
  ResourceTemplate,
  type McpServer,
} from "@modelcontextprotocol/server";
import { createMcpHandler, withMcpAuth } from "mcp-handler";
import type { SupabaseClient } from "@supabase/supabase-js";
import { blockRegistry, type BlockRegistry } from "@/blocks";
import { MCP_PROMPT_CATALOG, registerMcpPrompts } from "@/mcp/prompts";
import { verifyMcpRequest } from "@/mcp/auth";
import {
  MCP_INTERNAL_ERROR_MESSAGE,
  MCP_TEMPLATE_INPUT_MAX,
} from "@/config/constants";
import { resolveAppOrigin } from "@/lib/site-url";
import { createMcpResources } from "@/mcp/resources";
import { MCP_TOOL_CATALOG, createMcpTools } from "@/mcp/tools";
import {
  MCP_SERVER_INFO,
  MCP_SERVER_VERSION,
  type McpDeps,
  type McpServerRegistrar,
} from "@/mcp/types";

export interface RegisterMcpOptions {
  registry?: BlockRegistry;
  getSupabaseClient?: () => Promise<SupabaseClient | null>;
}

export function registerInotesMcpCapabilities(
  registrar: McpServerRegistrar,
  options: RegisterMcpOptions = {}
): void {
  const registry = options.registry ?? blockRegistry;
  const getSupabaseClient = options.getSupabaseClient ?? (async () => null);

  for (const resource of createMcpResources({ registry, getSupabaseClient })) {
    registrar.registerResource(resource);
  }

  for (const tool of MCP_TOOL_CATALOG) {
    registrar.registerTool(tool);
  }

  for (const prompt of MCP_PROMPT_CATALOG) {
    registrar.registerPrompt(prompt);
  }
}

function registerResources(server: McpServer, deps: McpDeps): void {
  for (const resource of createMcpResources(deps)) {
    const config = {
      description: resource.description,
      mimeType: resource.mimeType,
    };
    const respond = async (uri: URL, variables: Record<string, string>) => {
      if (
        Object.values(variables).some(
          (value) => value.length > MCP_TEMPLATE_INPUT_MAX
        )
      ) {
        throw new ResourceNotFoundError(uri.href);
      }
      let text: string | null;
      try {
        text = await resource.read(variables);
      } catch {
        throw new ProtocolError(
          ProtocolErrorCode.InternalError,
          MCP_INTERNAL_ERROR_MESSAGE
        );
      }
      if (text === null) throw new ResourceNotFoundError(uri.href);
      return {
        contents: [{ uri: uri.href, mimeType: resource.mimeType, text }],
      };
    };

    if (resource.uri.includes("{")) {
      server.registerResource(
        resource.name,
        new ResourceTemplate(resource.uri, { list: undefined }),
        config,
        (uri, variables) =>
          respond(
            uri,
            Object.fromEntries(
              Object.entries(variables).map(([key, value]) => [
                key,
                Array.isArray(value) ? (value[0] ?? "") : value,
              ])
            )
          )
      );
    } else {
      server.registerResource(resource.name, resource.uri, config, (uri) =>
        respond(uri, {})
      );
    }
  }
}

export function registerInotesMcpServer(
  server: McpServer,
  deps: McpDeps
): void {
  registerResources(server, deps);
  for (const tool of createMcpTools(deps)) {
    tool.register(server);
  }
  registerMcpPrompts(server, deps.registry ?? blockRegistry);
}

export function createInotesMcpHandler(
  deps: McpDeps
): (request: Request) => Promise<Response> {
  const handler = createMcpHandler(
    (server) => registerInotesMcpServer(server, deps),
    {
      serverInfo: {
        name: MCP_SERVER_INFO.name,
        version: MCP_SERVER_VERSION,
      },
    }
  );
  return withMcpAuth(handler, verifyMcpRequest, {
    required: true,
    resourceUrl: resolveAppOrigin(),
  });
}
