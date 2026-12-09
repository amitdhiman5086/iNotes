import { createElement, type ReactNode } from "react";

export type BlockCategory = "text" | "visual" | "callout" | "media" | "study";

export type BlockAuthor = "human" | "ai";

export interface BlockMeta {
  author?: BlockAuthor;
  collapsed?: boolean;
  tags?: string[];
  [key: string]: unknown;
}

export interface BlockInstance<
  TProps extends Record<string, unknown> = Record<string, unknown>,
> {
  id: string;
  type: string;
  props: TProps;
  children?: BlockInstance[];
  meta?: BlockMeta;
}

export interface BlockAiExample<
  TProps extends Record<string, unknown> = Record<string, unknown>,
> {
  description: string;
  block: BlockInstance<TProps>;
}

export interface BlockAiDefinition<
  TProps extends Record<string, unknown> = Record<string, unknown>,
> {
  description: string;
  whenToUse: string;
  whenNotToUse?: string;
  propSchema: Record<string, unknown>;
  examples: readonly BlockAiExample<TProps>[];
  allowedInAi: boolean;
}

export interface BlockRenderArgs<
  TProps extends Record<string, unknown> = Record<string, unknown>,
> {
  block: BlockInstance<TProps>;
  children?: ReactNode;
}

export interface BlockEditorArgs<
  TProps extends Record<string, unknown> = Record<string, unknown>,
> {
  block: BlockInstance<TProps>;
  onChange: (next: BlockInstance<TProps>) => void;
}

export interface BlockDefinition<
  TProps extends Record<string, unknown> = Record<string, unknown>,
> {
  type: string;
  label: string;
  category: BlockCategory;
  supportsChildren?: boolean;
  validateProps: (value: unknown) => value is TProps;
  render: (args: BlockRenderArgs<TProps>) => ReactNode;
  editor?: (args: BlockEditorArgs<TProps>) => ReactNode;
  ai: BlockAiDefinition<TProps>;
  toPlainText: (block: BlockInstance<TProps>) => string;
}

export interface RegisteredBlockDefinition {
  type: string;
  label: string;
  category: BlockCategory;
  supportsChildren: boolean;
  validateProps: (value: unknown) => boolean;
  render: (args: BlockRenderArgs) => ReactNode;
  editor?: (args: BlockEditorArgs) => ReactNode;
  ai: BlockAiDefinition;
  toPlainText: (block: BlockInstance) => string;
}

export interface AiBlockCatalogEntry {
  type: string;
  label: string;
  category: BlockCategory;
  supportsChildren: boolean;
  description: string;
  whenToUse: string;
  whenNotToUse?: string;
  propSchema: Record<string, unknown>;
  examples: readonly BlockAiExample[];
}

export function defineBlock<TProps extends Record<string, unknown>>(
  definition: BlockDefinition<TProps>
): RegisteredBlockDefinition {
  const { editor: Editor } = definition;
  return {
    type: definition.type,
    label: definition.label,
    category: definition.category,
    supportsChildren: Boolean(definition.supportsChildren),
    validateProps: (value: unknown) => definition.validateProps(value),
    render: ({ block, children }) => {
      if (!definition.validateProps(block.props)) {
        return null;
      }
      return definition.render({
        block: { ...block, props: block.props },
        children,
      });
    },
    editor: Editor
      ? ({ block, onChange }) => {
          if (!definition.validateProps(block.props)) {
            return null;
          }
          return createElement(Editor, {
            block: { ...block, props: block.props },
            onChange,
          });
        }
      : undefined,
    ai: {
      ...definition.ai,
      examples: definition.ai.examples,
    },
    toPlainText: (block) => {
      if (!definition.validateProps(block.props)) {
        return "";
      }
      return definition.toPlainText({ ...block, props: block.props });
    },
  };
}
