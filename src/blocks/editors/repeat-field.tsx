"use client";

import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

interface RepeatFieldProps<T> {
  legend: string;
  itemLabel: (index: number) => string;
  addLabel: string;
  items: readonly T[];
  min: number;
  max: number;
  createItem: () => T;
  onCommit: (next: T[]) => boolean;
  renderItem: (
    item: T,
    index: number,
    commitItem: (next: T) => boolean
  ) => ReactNode;
}

export function RepeatField<T>({
  legend,
  itemLabel,
  addLabel,
  items,
  min,
  max,
  createItem,
  onCommit,
  renderItem,
}: RepeatFieldProps<T>) {
  const t = useTranslations("BlockEditor");

  function replaceAt(index: number, next: T): boolean {
    return onCommit(items.map((item, i) => (i === index ? next : item)));
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    onCommit(next);
  }

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">{legend}</legend>
      <ul className="space-y-2">
        {items.map((item, index) => (
          <li key={index} className="flex items-start gap-1.5">
            <div className="min-w-0 flex-1">
              {renderItem(item, index, (next) => replaceAt(index, next))}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={index === 0}
              aria-label={t("moveUpAria", { item: itemLabel(index) })}
              onClick={() => move(index, -1)}
            >
              <ArrowUp strokeWidth={1.75} />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={index === items.length - 1}
              aria-label={t("moveDownAria", { item: itemLabel(index) })}
              onClick={() => move(index, 1)}
            >
              <ArrowDown strokeWidth={1.75} />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={items.length <= min}
              aria-label={t("removeAria", { item: itemLabel(index) })}
              onClick={() => onCommit(items.filter((_, i) => i !== index))}
            >
              <Trash2 strokeWidth={1.75} />
            </Button>
          </li>
        ))}
      </ul>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="min-w-[110px] justify-center"
        disabled={items.length >= max}
        onClick={() => onCommit([...items, createItem()])}
      >
        <Plus className="size-4" strokeWidth={1.75} />
        {addLabel}
      </Button>
    </fieldset>
  );
}
