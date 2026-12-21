import type { DiagramNode } from "@/blocks/definitions/arrow-flow";

export type DiagramOrientation = "grid" | "stack";

export interface PositionedNode {
  node: DiagramNode;
  x: number;
  y: number;
  w: number;
  h: number;
  isFocal: boolean;
}

export interface DiagramLayout {
  positions: PositionedNode[];
  width: number;
  height: number;
  sketchLabelSize: number;
  technicalLabelSize: number;
  subSize: number;
}

const COLS = 3;
const BOX_H = 66;
const PAD_Y = 22;

const GRID = { boxW: 196, gapX: 62, gapY: 64, padX: 24 } as const;
const STACK = { boxW: 200, gapY: 44, padX: 8 } as const;

function isFocalIndex(index: number, count: number): boolean {
  return index === count - 1 || index === Math.floor(count / 2);
}

export function getDiagramDimensions(
  nodeCount: number,
  orientation: DiagramOrientation,
): { width: number; height: number } {
  if (orientation === "stack") {
    return {
      width: STACK.padX * 2 + STACK.boxW,
      height: PAD_Y * 2 + nodeCount * BOX_H + Math.max(0, nodeCount - 1) * STACK.gapY,
    };
  }

  const rows = Math.ceil(nodeCount / COLS);
  const colsUsed = Math.min(nodeCount, COLS);
  return {
    width:
      GRID.padX * 2 + colsUsed * GRID.boxW + Math.max(0, colsUsed - 1) * GRID.gapX,
    height: PAD_Y * 2 + rows * BOX_H + Math.max(0, rows - 1) * GRID.gapY,
  };
}

export function buildDiagramLayout(
  nodes: DiagramNode[],
  orientation: DiagramOrientation,
): DiagramLayout {
  const { width, height } = getDiagramDimensions(nodes.length, orientation);
  if (orientation === "stack") {
    return {
      positions: nodes.map((node, index) => ({
        node,
        x: STACK.padX,
        y: PAD_Y + index * (BOX_H + STACK.gapY),
        w: STACK.boxW,
        h: BOX_H,
        isFocal: isFocalIndex(index, nodes.length),
      })),
      width,
      height,
      sketchLabelSize: 20,
      technicalLabelSize: 15,
      subSize: 14,
    };
  }

  return {
    positions: nodes.map((node, index) => {
      const row = Math.floor(index / COLS);
      const colInRow = index % COLS;
      // Serpentine layout: even rows go left->right, odd rows go right->left
      const col = row % 2 === 0 ? colInRow : COLS - 1 - colInRow;
      return {
        node,
        x: GRID.padX + col * (GRID.boxW + GRID.gapX),
        y: PAD_Y + row * (BOX_H + GRID.gapY),
        w: GRID.boxW,
        h: BOX_H,
        isFocal: isFocalIndex(index, nodes.length),
      };
    }),
    width,
    height,
    sketchLabelSize: 20,
    technicalLabelSize: 14,
    subSize: 12,
  };
}
