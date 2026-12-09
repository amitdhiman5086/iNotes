import type { RegisteredBlockDefinition } from "@/blocks/types";
import { headingBlock } from "@/blocks/definitions/heading";
import { paragraphBlock } from "@/blocks/definitions/paragraph";

export const INITIAL_BLOCK_DEFINITIONS: readonly RegisteredBlockDefinition[] = [
  headingBlock,
  paragraphBlock,
];
