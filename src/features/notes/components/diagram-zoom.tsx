"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { clampOffset, clampScale } from "@/features/notes/zoom";

const ZOOM_STEP = 1.5;

interface View {
  scale: number;
  x: number;
  y: number;
}

interface Point {
  x: number;
  y: number;
}

export function DiagramZoom({ children }: { children: ReactNode }) {
  const t = useTranslations("Diagram");
  const viewportRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const view = useRef<View>({ scale: 1, x: 0, y: 0 });
  const pointers = useRef(new Map<number, Point>());

  function apply(scale: number, x: number, y: number) {
    const viewport = viewportRef.current;
    const content = contentRef.current;
    if (!viewport || !content) return;
    const nextScale = clampScale(scale);
    const next = {
      scale: nextScale,
      x: clampOffset(x, nextScale, content.offsetWidth, viewport.clientWidth),
      y: clampOffset(y, nextScale, content.offsetHeight, viewport.clientHeight),
    };
    view.current = next;
    content.style.transform = `translate3d(${next.x}px, ${next.y}px, 0) scale(${next.scale})`;
  }

  function zoomAround(focus: Point, factor: number, pan: Point) {
    const { scale, x, y } = view.current;
    const nextScale = clampScale(scale * factor);
    const ratio = nextScale / scale;
    apply(
      nextScale,
      focus.x - (focus.x - x) * ratio + pan.x,
      focus.y - (focus.y - y) * ratio + pan.y,
    );
  }

  function relativeToCenter(point: Point): Point {
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) return point;
    return {
      x: point.x - rect.left - rect.width / 2,
      y: point.y - rect.top - rect.height / 2,
    };
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    const current = { x: event.clientX, y: event.clientY };
    const others = [...pointers.current].filter(([id]) => id !== event.pointerId);
    pointers.current.set(event.pointerId, current);

    if (others.length === 0) {
      apply(
        view.current.scale,
        view.current.x + current.x - previous.x,
        view.current.y + current.y - previous.y,
      );
      return;
    }

    const anchor = others[0][1];
    const before = Math.hypot(previous.x - anchor.x, previous.y - anchor.y);
    const after = Math.hypot(current.x - anchor.x, current.y - anchor.y);
    if (before === 0) return;
    const midBefore = { x: (previous.x + anchor.x) / 2, y: (previous.y + anchor.y) / 2 };
    const midAfter = { x: (current.x + anchor.x) / 2, y: (current.y + anchor.y) / 2 };
    zoomAround(relativeToCenter(midBefore), after / before, {
      x: midAfter.x - midBefore.x,
      y: midAfter.y - midBefore.y,
    });
  }

  function handlePointerEnd(event: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId);
  }

  return (
    <div className="relative min-h-0 flex-1">
      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        className="flex h-full touch-none items-center justify-center overflow-hidden overscroll-contain"
      >
        <div ref={contentRef} className="w-full p-4">
          {children}
        </div>
      </div>
      <div className="absolute right-4 bottom-4 flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="icon-lg"
          aria-label={t("zoomOut")}
          onClick={() => zoomAround({ x: 0, y: 0 }, 1 / ZOOM_STEP, { x: 0, y: 0 })}
        >
          <Minus strokeWidth={1.75} />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon-lg"
          aria-label={t("zoomIn")}
          onClick={() => zoomAround({ x: 0, y: 0 }, ZOOM_STEP, { x: 0, y: 0 })}
        >
          <Plus strokeWidth={1.75} />
        </Button>
      </div>
    </div>
  );
}
