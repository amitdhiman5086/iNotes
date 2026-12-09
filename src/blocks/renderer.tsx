import { blockRegistry, type BlockRegistry } from "@/blocks/registry";
import { UnknownBlock } from "@/blocks/components/unknown-block";
import type { BlockInstance } from "@/blocks/types";
import { BLOCK_NESTING } from "@/config/constants";

interface BlockRendererProps {
  blocks: readonly BlockInstance[];
  registry?: BlockRegistry;
  depth?: number;
}

export function BlockRenderer({
  blocks,
  registry = blockRegistry,
  depth = 1,
}: BlockRendererProps) {
  return blocks.map((block) => {
    const def = registry.get(block.type);
    if (!def || !def.validateProps(block.props)) {
      return <UnknownBlock key={block.id} />;
    }
    const children =
      def.supportsChildren &&
      block.children?.length &&
      depth < BLOCK_NESTING.maxDepth ? (
        <BlockRenderer
          blocks={block.children}
          registry={registry}
          depth={depth + 1}
        />
      ) : undefined;
    return (
      <div key={block.id} data-block-type={block.type}>
        {def.render({ block, children })}
      </div>
    );
  });
}
