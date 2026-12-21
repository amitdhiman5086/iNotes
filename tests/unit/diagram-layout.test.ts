import { describe, expect, it } from "vitest";
import { buildDiagramLayout } from "@/features/notes/diagram-layout";
import { clampOffset, clampScale } from "@/features/notes/zoom";

const nodes = Array.from({ length: 5 }, (_, index) => ({
  label: `Step ${index + 1}`,
}));

describe("buildDiagramLayout", () => {
  it("serpentines three columns wide in grid mode", () => {
    const { positions } = buildDiagramLayout(nodes, "grid");
    expect(positions.map(({ y }) => y)).toEqual([22, 22, 22, 152, 152]);
    expect(positions[3].x).toBe(positions[2].x);
  });

  it("stacks one node per row under the breakpoint", () => {
    const { positions, width } = buildDiagramLayout(nodes, "stack");
    expect(new Set(positions.map(({ x }) => x)).size).toBe(1);
    const ys = positions.map(({ y }) => y);
    expect([...ys].sort((a, b) => a - b)).toEqual(ys);
    expect(new Set(ys).size).toBe(nodes.length);
    expect(width).toBeLessThanOrEqual(240);
  });

  it("keeps stacked labels at 14px or larger", () => {
    const layout = buildDiagramLayout(nodes, "stack");
    expect(layout.subSize).toBeGreaterThanOrEqual(14);
    expect(layout.technicalLabelSize).toBeGreaterThanOrEqual(14);
    expect(layout.sketchLabelSize).toBeGreaterThanOrEqual(14);
  });

  it("marks the last node as focal", () => {
    const { positions } = buildDiagramLayout(nodes, "stack");
    expect(positions.at(-1)?.isFocal).toBe(true);
  });
});

describe("zoom math", () => {
  it("clamps scale between 1 and the max", () => {
    expect(clampScale(0.4)).toBe(1);
    expect(clampScale(9)).toBe(4);
    expect(clampScale(2)).toBe(2);
  });

  it("only allows panning when content overflows the viewport", () => {
    expect(clampOffset(50, 1, 200, 300)).toBe(0);
    expect(clampOffset(500, 2, 200, 300)).toBe(50);
    expect(clampOffset(-500, 2, 200, 300)).toBe(-50);
  });
});
