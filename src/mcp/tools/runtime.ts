import type {
  CallToolResult,
  McpServer,
  StandardSchemaWithJSON,
} from "@modelcontextprotocol/server";
import type { z } from "zod";
import type { BlockRegistry } from "@/blocks";
import { toolError } from "@/mcp/tools/result";
import { getToolDescriptor } from "@/mcp/tools/catalog";
import type {
  McpOwnerContext,
  McpToolDefinition,
  McpToolName,
} from "@/mcp/types";

export interface ToolRuntime {
  registry: BlockRegistry;
  getOwnerContext: () => Promise<McpOwnerContext | null>;
  revalidate: () => void;
}

export function defineMcpTool<Schema extends z.ZodObject>(
  name: McpToolName,
  inputSchema: Schema,
  run: (input: z.infer<Schema>) => Promise<CallToolResult>
): McpToolDefinition {
  const descriptor = getToolDescriptor(name);
  const transportSchema: StandardSchemaWithJSON = inputSchema;
  return {
    ...descriptor,
    register(server: McpServer) {
      server.registerTool(
        descriptor.name,
        {
          title: descriptor.title,
          description: descriptor.description,
          inputSchema: transportSchema,
          annotations: descriptor.annotations,
        },
        async (input) => {
          const parsed = inputSchema.safeParse(input);
          if (!parsed.success) return toolError("invalid");
          try {
            return await run(parsed.data);
          } catch {
            return toolError("failed");
          }
        }
      );
    },
  };
}

export async function withOwner(
  runtime: ToolRuntime,
  run: (context: McpOwnerContext) => Promise<CallToolResult>
): Promise<CallToolResult> {
  const context = await runtime.getOwnerContext();
  if (!context) return toolError("unavailable");
  return run(context);
}
