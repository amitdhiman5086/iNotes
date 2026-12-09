import { INITIAL_BLOCK_DEFINITIONS } from "@/blocks/definitions";
import { collectBlocks } from "@/blocks/tree";
import type {
  AiBlockCatalogEntry,
  BlockCategory,
  BlockInstance,
  RegisteredBlockDefinition,
} from "@/blocks/types";

export interface BlockRegistry {
  register: (definition: RegisteredBlockDefinition) => void;
  get: (type: string) => RegisteredBlockDefinition | undefined;
  has: (type: string) => boolean;
  list: () => RegisteredBlockDefinition[];
  listByCategory: (category: BlockCategory) => RegisteredBlockDefinition[];
  getAiBlockCatalog: () => AiBlockCatalogEntry[];
  extractPlainText: (blocks: readonly BlockInstance[]) => string;
}

export function createBlockRegistry(
  initialDefinitions: readonly RegisteredBlockDefinition[] = []
): BlockRegistry {
  const definitions = new Map<string, RegisteredBlockDefinition>();

  function register(definition: RegisteredBlockDefinition) {
    const key = definition.type.trim();
    if (!key) {
      throw new Error("Block definition type must be a non-empty string.");
    }
    if (definitions.has(key)) {
      throw new Error(`Block type "${key}" is already registered.`);
    }
    definitions.set(key, definition);
  }

  for (const definition of initialDefinitions) {
    register(definition);
  }

  function extractFromList(blocks: readonly BlockInstance[]): string[] {
    const parts: string[] = [];
    for (const block of blocks) {
      const def = definitions.get(block.type);
      if (def) {
        const text = def.toPlainText(block).trim();
        if (text) {
          parts.push(text);
        }
      }
      if (block.children && block.children.length > 0) {
        parts.push(...extractFromList(block.children));
      }
    }
    return parts;
  }

  return {
    register,
    get: (type) => definitions.get(type),
    has: (type) => definitions.has(type),
    list: () => Array.from(definitions.values()),
    listByCategory: (category) =>
      Array.from(definitions.values()).filter((d) => d.category === category),
    getAiBlockCatalog: () =>
      Array.from(definitions.values())
        .filter((d) => d.ai.allowedInAi)
        .map((d) => ({
          type: d.type,
          label: d.label,
          category: d.category,
          supportsChildren: d.supportsChildren,
          description: d.ai.description,
          whenToUse: d.ai.whenToUse,
          ...(d.ai.whenNotToUse ? { whenNotToUse: d.ai.whenNotToUse } : {}),
          propSchema: d.ai.propSchema,
          examples: d.ai.examples,
        })),
    extractPlainText: (blocks) => extractFromList(blocks).join("\n"),
  };
}

export const blockRegistry = createBlockRegistry(INITIAL_BLOCK_DEFINITIONS);

export function collectDiagramBlocks(
  blocks: readonly BlockInstance[],
  registry: BlockRegistry = blockRegistry
): BlockInstance[] {
  return collectBlocks(blocks, (block) => {
    const definition = registry.get(block.type);
    return definition?.category === "visual" && !definition.supportsChildren;
  });
}
