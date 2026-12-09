import type { RegisteredBlockDefinition } from "@/blocks/types";
import { arrowFlowBlock } from "@/blocks/definitions/arrow-flow";
import { calloutBlock } from "@/blocks/definitions/callout";
import { codeBlock } from "@/blocks/definitions/code";
import { flashcardBlock } from "@/blocks/definitions/flashcard";
import { headingBlock } from "@/blocks/definitions/heading";
import { imageBlock } from "@/blocks/definitions/image";
import { listBlock } from "@/blocks/definitions/list";
import { paragraphBlock } from "@/blocks/definitions/paragraph";
import { sketchBlock } from "@/blocks/definitions/sketch";
import { columnsBlock } from "@/blocks/definitions/columns";
import { toggleBlock } from "@/blocks/definitions/toggle";

export const INITIAL_BLOCK_DEFINITIONS: readonly RegisteredBlockDefinition[] = [
  headingBlock,
  paragraphBlock,
  listBlock,
  calloutBlock,
  codeBlock,
  imageBlock,
  arrowFlowBlock,
  sketchBlock,
  toggleBlock,
  columnsBlock,
  flashcardBlock,
];
