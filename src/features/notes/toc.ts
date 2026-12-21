import type { BlockInstance } from "@/blocks/types";

export interface TocEntry {
  id: string;
  text: string;
  level: 1 | 2 | 3;
}

export function getHeadingAnchor(blockId: string): string {
  return `section-${blockId}`;
}

export function collectHeadings(blocks: readonly BlockInstance[]): TocEntry[] {
  return blocks.flatMap((block) => {
    const own: TocEntry[] =
      block.type === "heading" &&
      typeof block.props.text === "string" &&
      (block.props.level === 1 || block.props.level === 2 || block.props.level === 3)
        ? [
            {
              id: getHeadingAnchor(block.id),
              text: block.props.text,
              level: block.props.level,
            },
          ]
        : [];
    return [...own, ...collectHeadings(block.children ?? [])];
  });
}
