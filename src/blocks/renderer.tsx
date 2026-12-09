import { blockRegistry, type BlockRegistry } from "@/blocks/registry";
import { UnknownBlock } from "@/blocks/components/unknown-block";
import type { BlockInstance } from "@/blocks/types";

interface BlockRendererProps {
  blocks: readonly BlockInstance[];
  registry?: BlockRegistry;
}

export function BlockRenderer({
  blocks,
  registry = blockRegistry,
}: BlockRendererProps) {
  return blocks.map((block) => {
    const def = registry.get(block.type);
    if (!def || !def.validateProps(block.props)) {
      return <UnknownBlock key={block.id} />;
    }
    const children =
      def.supportsChildren && block.children?.length ? (
        <BlockRenderer blocks={block.children} registry={registry} />
      ) : undefined;
    return (
      <div key={block.id} data-block-type={block.type}>
        {def.render({ block, children })}
      </div>
    );
  });
}
