"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import type { BlockInstance } from "@/blocks";
import {
  arrowFlowPropsSchema,
  type DiagramNode,
} from "@/blocks/definitions/arrow-flow";
import { sketchPropsSchema } from "@/blocks/definitions/sketch";
import { BLOCK_LIMITS } from "@/config/constants";
import { INOTES_THEME, type DiagramStyle } from "@/config/theme";
import {
  buildConnectorPath,
  buildDiagramGeometry,
} from "@/features/notes/components/sketch-diagram";
import { cn } from "@/lib/utils";

function parseNodes(block: BlockInstance): DiagramNode[] {
  const raw = block.props.nodes;
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is DiagramNode =>
      typeof item === "object" &&
      item !== null &&
      typeof (item as DiagramNode).label === "string"
  );
}

const INPUT_STOP_KEYS = new Set([
  "Enter",
  "Escape",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Delete",
  "Backspace",
  "/",
]);

export function EditableDiagram({
  block,
  selected,
  onSelect,
  onChange,
}: {
  block: BlockInstance;
  selected: boolean;
  onSelect: () => void;
  onChange: (next: BlockInstance) => void;
}) {
  const t = useTranslations("Studio");
  const tDiagram = useTranslations("Diagram");
  const baseId = useId().replace(/:/g, "");
  const titleId = `${baseId}-title`;
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [draftLabel, setDraftLabel] = useState("");
  const cancelledRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const nodeBtnRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const connected = block.type === "arrow_flow";
  const schema = connected ? arrowFlowPropsSchema : sketchPropsSchema;
  const nodes = parseNodes(block);
  const caption =
    typeof block.props.caption === "string" ? block.props.caption : undefined;
  const styleMode: DiagramStyle =
    block.props.styleMode === "technical" ? "technical" : INOTES_THEME.diagramStyle;
  const isSketch = styleMode === "sketch";

  useEffect(() => {
    if (editingIndex !== null) {
      cancelledRef.current = false;
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editingIndex]);

  if (nodes.length === 0) return null;

  const { positioned, viewWidth, viewHeight } = buildDiagramGeometry(nodes);
  const markerId = `${baseId}-${isSketch ? "sketch" : "tech"}`;
  const canAdd = nodes.length < BLOCK_LIMITS.diagramNodesMax;
  const svgTitle =
    caption ||
    tDiagram(connected ? "defaultAriaLabel" : "boxesAriaLabel", {
      count: nodes.length,
    });

  function commitProps(nextNodes: DiagramNode[]): boolean {
    const parsed = schema.safeParse({ ...block.props, nodes: nextNodes });
    if (!parsed.success) return false;
    onChange({ ...block, props: parsed.data });
    return true;
  }

  function startRename(index: number) {
    const target = nodes[index];
    if (!target) return;
    cancelledRef.current = false;
    setDraftLabel(target.label);
    setEditingIndex(index);
  }

  function commitRename(index: number) {
    if (cancelledRef.current) {
      cancelledRef.current = false;
      setEditingIndex(null);
      return;
    }
    const trimmed = draftLabel.trim();
    if (trimmed.length > 0 && trimmed !== nodes[index]?.label) {
      const next = nodes.map((node, i) =>
        i === index ? { ...node, label: trimmed } : node
      );
      commitProps(next);
    }
    setEditingIndex(null);
  }

  function cancelRename(index: number) {
    cancelledRef.current = true;
    setEditingIndex(null);
    requestAnimationFrame(() => nodeBtnRefs.current[index]?.focus());
  }

  function addNodeAfter(index: number) {
    if (!canAdd) return;
    const inserted: DiagramNode = { label: t("diagramNewNode") };
    const next = [
      ...nodes.slice(0, index + 1),
      inserted,
      ...nodes.slice(index + 1),
    ];
    if (commitProps(next)) {
      onSelect();
      setDraftLabel(inserted.label);
      setEditingIndex(index + 1);
    }
  }

  return (
    <figure className="group/diagram @container my-6 min-w-0 rounded-xl border border-border bg-secondary/75 p-4">
      <figcaption className="mb-3 flex flex-col items-start gap-1 text-xs text-muted-foreground @xs:flex-row @xs:justify-between @xs:gap-2">
        <span className="min-w-0 break-normal font-hand text-xl font-bold text-foreground">
          {caption || tDiagram("defaultCaption")}
        </span>
      </figcaption>

      <div className="relative">
        <svg
          viewBox={`0 0 ${viewWidth} ${viewHeight}`}
          className="block h-auto w-full"
          role="img"
          aria-labelledby={titleId}
        >
          <title id={titleId}>{svgTitle}</title>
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
              <g key={`${idx}-${node.label}`}>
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

                {editingIndex === idx ? null : (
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
                )}

                {node.sub && editingIndex !== idx ? (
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

        {positioned.map((item, idx) => {
          const leftPct = (item.x / viewWidth) * 100;
          const topPct = (item.y / viewHeight) * 100;
          const widthPct = (item.w / viewWidth) * 100;
          const heightPct = (item.h / viewHeight) * 100;
          const plusLeftPct = ((item.x + item.w) / viewWidth) * 100;
          const plusTopPct = ((item.y + item.h / 2) / viewHeight) * 100;

          return (
            <div key={`overlay-${idx}`}>
              {editingIndex === idx ? (
                <input
                  ref={inputRef}
                  type="text"
                  value={draftLabel}
                  maxLength={BLOCK_LIMITS.diagramLabelMax}
                  aria-label={t("diagramRenameNodeAria", {
                    label: item.node.label,
                  })}
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    width: `${widthPct}%`,
                    height: `${heightPct}%`,
                  }}
                  onClick={(event) => event.stopPropagation()}
                  onChange={(event) => setDraftLabel(event.target.value)}
                  onBlur={() => commitRename(idx)}
                  onKeyDown={(event) => {
                    if (
                      !(event.metaKey || event.ctrlKey) &&
                      INPUT_STOP_KEYS.has(event.key)
                    ) {
                      event.stopPropagation();
                    }
                    if (event.key === "Enter") {
                      event.preventDefault();
                      commitRename(idx);
                      requestAnimationFrame(() =>
                        nodeBtnRefs.current[idx]?.focus()
                      );
                    } else if (event.key === "Escape") {
                      event.preventDefault();
                      event.nativeEvent.stopImmediatePropagation();
                      cancelRename(idx);
                    }
                  }}
                  className={cn(
                    "absolute z-10 min-h-11 rounded-md bg-card/95 px-2 text-center text-foreground shadow-xs outline-2 outline-ring",
                    isSketch
                      ? "font-hand text-lg font-bold"
                      : "font-sans text-base font-bold md:text-sm"
                  )}
                />
              ) : (
                <button
                  ref={(el) => {
                    nodeBtnRefs.current[idx] = el;
                  }}
                  type="button"
                  tabIndex={selected ? 0 : -1}
                  aria-label={t("diagramRenameNodeAria", {
                    label: item.node.label,
                  })}
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    width: `${widthPct}%`,
                    height: `${heightPct}%`,
                  }}
                  onClick={(event) => {
                    event.stopPropagation();
                    if (selected) {
                      startRename(idx);
                    } else {
                      onSelect();
                    }
                  }}
                  onDoubleClick={(event) => {
                    event.stopPropagation();
                    onSelect();
                    startRename(idx);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      event.stopPropagation();
                      startRename(idx);
                    }
                  }}
                  className="absolute cursor-text rounded-md bg-transparent focus-visible:outline-2 focus-visible:outline-ring"
                />
              )}

              {canAdd ? (
                <button
                  type="button"
                  tabIndex={selected ? 0 : -1}
                  aria-label={t("diagramAddNodeAfterAria", {
                    label: item.node.label,
                  })}
                  style={{
                    left: `${plusLeftPct}%`,
                    top: `${plusTopPct}%`,
                  }}
                  onClick={(event) => {
                    event.stopPropagation();
                    addNodeAfter(idx);
                  }}
                  className={cn(
                    "hit-area absolute z-10 flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-xs hover:border-primary hover:text-primary focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-ring",
                    selected
                      ? "opacity-100"
                      : "opacity-0 group-hover/diagram:opacity-100"
                  )}
                >
                  <Plus className="size-3.5" strokeWidth={2} />
                </button>
              ) : null}
            </div>
          );
        })}
      </div>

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
