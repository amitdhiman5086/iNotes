import { useTranslations } from "next-intl";
import { INOTES_THEME, type DiagramStyle } from "@/config/theme";
import type { DiagramNode } from "@/blocks/definitions/arrow-flow";

interface SketchDiagramProps {
  nodes: DiagramNode[];
  caption?: string;
  styleMode?: DiagramStyle;
  connected?: boolean;
}

export interface PositionedNode {
  node: DiagramNode;
  x: number;
  y: number;
  w: number;
  h: number;
  isFocal: boolean;
}

const COLS = 3;
const BOX_W = 196;
const BOX_H = 66;
const GAP_X = 62;
const GAP_Y = 64;
const PAD_X = 24;
const PAD_Y = 22;

function buildPositions(nodes: DiagramNode[]): PositionedNode[] {
  return nodes.map((node, index) => {
    const row = Math.floor(index / COLS);
    const colInRow = index % COLS;
    // Serpentine layout: even rows go left->right, odd rows go right->left
    const col = row % 2 === 0 ? colInRow : COLS - 1 - colInRow;
    const x = PAD_X + col * (BOX_W + GAP_X);
    const y = PAD_Y + row * (BOX_H + GAP_Y);
    const isFocal = index === nodes.length - 1 || index === Math.floor(nodes.length / 2);
    return { node, x, y, w: BOX_W, h: BOX_H, isFocal };
  });
}

export function buildDiagramGeometry(nodes: DiagramNode[]) {
  const positioned = buildPositions(nodes);
  const rows = Math.ceil(nodes.length / COLS);
  const colsUsed = Math.min(nodes.length, COLS);
  const viewWidth = PAD_X * 2 + colsUsed * BOX_W + Math.max(0, colsUsed - 1) * GAP_X;
  const viewHeight = PAD_Y * 2 + rows * BOX_H + Math.max(0, rows - 1) * GAP_Y;
  return { positioned, viewWidth, viewHeight };
}

export function buildConnectorPath(
  from: PositionedNode,
  to: PositionedNode,
  sketch: boolean
): string {
  const sameRow = from.y === to.y;
  if (sameRow) {
    const movingRight = to.x > from.x;
    const x1 = movingRight ? from.x + from.w + 4 : from.x - 4;
    const x2 = movingRight ? to.x - 6 : to.x + to.w + 6;
    const y = from.y + from.h / 2;
    if (!sketch) {
      return `M ${x1} ${y} L ${x2} ${y}`;
    }
    const midX = (x1 + x2) / 2;
    const wobble = movingRight ? -4 : 4;
    return `M ${x1} ${y} Q ${midX} ${y + wobble} ${x2} ${y}`;
  }

  // Vertical step down to next row
  const cx = from.x + from.w / 2;
  const y1 = from.y + from.h + 4;
  const y2 = to.y - 6;
  if (!sketch) {
    return `M ${cx} ${y1} L ${cx} ${y2}`;
  }
  const midY = (y1 + y2) / 2;
  return `M ${cx} ${y1} Q ${cx + 6} ${midY} ${cx} ${y2}`;
}

export function SketchDiagram({
  nodes,
  caption,
  styleMode = INOTES_THEME.diagramStyle,
  connected = true,
}: SketchDiagramProps) {
  const t = useTranslations("Diagram");
  if (nodes.length === 0) return null;

  const isSketch = styleMode === "sketch";
  const { positioned, viewWidth, viewHeight } = buildDiagramGeometry(nodes);
  const markerId = isSketch ? "inotes-arrow-sketch" : "inotes-arrow-tech";

  return (
    <figure className="@container my-6 min-w-0 rounded-xl border border-border bg-secondary/75 p-4">
      <figcaption className="mb-3 flex flex-col items-start gap-1 text-xs text-muted-foreground @xs:flex-row @xs:justify-between @xs:gap-2">
        <span className="min-w-0 break-normal font-hand text-xl font-bold text-foreground">
          {caption || t("defaultCaption")}
        </span>
        <span className="shrink-0 whitespace-nowrap @xs:pt-1 @xs:text-right font-mono text-xs">
          {isSketch ? t("sketchBadge") : t("technicalBadge")}
        </span>
      </figcaption>

      <svg
        viewBox={`0 0 ${viewWidth} ${viewHeight}`}
        className="block h-auto w-full"
        role="img"
        aria-label={
          caption ||
          t(connected ? "defaultAriaLabel" : "boxesAriaLabel", {
            count: nodes.length,
          })
        }
      >
        <defs>
          {!connected ? null : isSketch ? (
            <marker
              id={markerId}
              viewBox="0 0 12 12"
              refX="10"
              refY="6"
              markerWidth="8"
              markerHeight="8"
              orient="auto-start-reverse"
            >
              <path
                d="M 1 2 L 10 6 L 2 10"
                fill="none"
                stroke="var(--inotes-secondary-ink)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </marker>
          ) : (
            <marker
              id={markerId}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path
                d="M 1 1.5 L 8.5 5 L 1 8.5 Z"
                fill="var(--inotes-secondary-ink)"
              />
            </marker>
          )}
        </defs>

        {positioned.map((item, idx) => {
          const stroke = item.isFocal ? "var(--primary)" : "var(--foreground)";
          const fill = item.isFocal ? "var(--inotes-example-bg)" : "var(--card)";
          const { x, y, w, h, node } = item;
          const labelY = node.sub ? y + 30 : y + 38;
          const sketchPath = `M ${x + 6} ${y + 1} Q ${x + w / 2} ${y - 2} ${x + w - 6} ${y + 2}
             Q ${x + w + 2} ${y + h / 2} ${x + w - 4} ${y + h - 1}
             Q ${x + w / 2} ${y + h + 2} ${x + 5} ${y + h - 2}
             Q ${x - 2} ${y + h / 2} ${x + 6} ${y + 1} Z`;

          return (
            <g key={`${node.label}-${idx}`}>
              {isSketch ? (
                <path
                  d={sketchPath}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              ) : (
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx="7"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth="1.5"
                />
              )}

              <text
                x={x + w / 2}
                y={labelY}
                textAnchor="middle"
                className={
                  isSketch
                    ? "fill-foreground font-hand text-[20px] font-bold"
                    : "fill-foreground font-sans text-[14px] font-bold"
                }
              >
                {node.label}
              </text>

              {node.sub ? (
                <text
                  x={x + w / 2}
                  y={y + 49}
                  textAnchor="middle"
                  className="fill-muted-foreground font-sans text-[12px]"
                >
                  {node.sub}
                </text>
              ) : null}
            </g>
          );
        })}

        {(connected ? positioned.slice(0, -1) : []).map((from, idx) => {
          const to = positioned[idx + 1];
          const path = buildConnectorPath(from, to, isSketch);
          return (
            <path
              key={`arrow-${idx}`}
              d={path}
              fill="none"
              stroke="var(--inotes-secondary-ink)"
              strokeWidth={isSketch ? "2" : "1.75"}
              strokeLinecap="round"
              markerEnd={`url(#${markerId})`}
            />
          );
        })}
      </svg>
      <ol className="sr-only">
        {nodes.map((node, idx) => (
          <li key={`${node.label}-${idx}`}>
            {node.sub ? `${node.label}: ${node.sub}` : node.label}
          </li>
        ))}
      </ol>
    </figure>
  );
}
