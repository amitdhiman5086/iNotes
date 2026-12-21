import { useId, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { INOTES_THEME, type DiagramStyle } from "@/config/theme";
import type { DiagramNode } from "@/blocks/definitions/arrow-flow";
import { DiagramExpand } from "@/features/notes/components/diagram-expand";
import {
  buildDiagramLayout,
  type DiagramOrientation,
  type PositionedNode,
} from "@/features/notes/diagram-layout";

interface SketchDiagramProps {
  nodes: DiagramNode[];
  caption?: string;
  styleMode?: DiagramStyle;
  connected?: boolean;
  control?: ReactNode;
}

export type { PositionedNode };

export function buildDiagramGeometry(nodes: DiagramNode[]) {
  const { positions, width, height } = buildDiagramLayout(nodes, "grid");
  return { positioned: positions, viewWidth: width, viewHeight: height };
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

function DiagramSvg({
  nodes,
  orientation,
  isSketch,
  connected,
  label,
  className,
}: {
  nodes: DiagramNode[];
  orientation: DiagramOrientation;
  isSketch: boolean;
  connected: boolean;
  label: string;
  className: string;
}) {
  const instanceId = useId();
  const titleId = `${instanceId}-title`;
  const layout = buildDiagramLayout(nodes, orientation);
  const { positions, width, height } = layout;
  const markerId = `inotes-arrow-${isSketch ? "sketch" : "tech"}-${orientation}-${instanceId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const labelSize = isSketch ? layout.sketchLabelSize : layout.technicalLabelSize;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`h-auto w-full ${className}`}
      role="img"
      aria-labelledby={titleId}
      aria-label={label}
    >
      <title id={titleId}>{label}</title>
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

      {positions.map((item, idx) => {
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
              fontSize={labelSize}
              className={
                isSketch
                  ? "fill-foreground font-hand font-bold"
                  : "fill-foreground font-sans font-bold"
              }
            >
              {node.label}
            </text>

            {node.sub ? (
              <text
                x={x + w / 2}
                y={y + 49}
                textAnchor="middle"
                fontSize={layout.subSize}
                className="fill-muted-foreground font-sans"
              >
                {node.sub}
              </text>
            ) : null}
          </g>
        );
      })}

      {(connected ? positions.slice(0, -1) : []).map((from, idx) => {
        const to = positions[idx + 1];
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
  );
}

export function SketchDiagram({
  nodes,
  caption,
  styleMode = INOTES_THEME.diagramStyle,
  connected = true,
  control,
}: SketchDiagramProps) {
  const t = useTranslations("Diagram");
  if (nodes.length === 0) return null;

  const isSketch = styleMode === "sketch";
  const label =
    caption ||
    t(connected ? "defaultAriaLabel" : "boxesAriaLabel", {
      count: nodes.length,
    });

  return (
    <figure className="@container my-6 min-w-0 rounded-xl border border-border bg-secondary/75 p-4">
      <figcaption className="mb-3 flex items-start justify-between gap-2">
        <span className="min-w-0 break-normal font-hand text-xl font-bold text-foreground">
          {caption || t("defaultCaption")}
        </span>
        {control}
      </figcaption>

      <DiagramExpand
        label={label}
        trigger={
          <DiagramSvg
            nodes={nodes}
            orientation="stack"
            isSketch={isSketch}
            connected={connected}
            label={label}
            className="block"
          />
        }
        expanded={
          <DiagramSvg
            nodes={nodes}
            orientation="stack"
            isSketch={isSketch}
            connected={connected}
            label={label}
            className="block"
          />
        }
      />
      <DiagramSvg
        nodes={nodes}
        orientation="grid"
        isSketch={isSketch}
        connected={connected}
        label={label}
        className="hidden sm:block"
      />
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
