"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import type { z } from "zod";
import type { BlockEditorArgs, BlockInstance } from "@/blocks/types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

export type EditorProps<TProps extends Record<string, unknown>> =
  BlockEditorArgs<TProps> & { schema: z.ZodType<TProps> };

export type TryChange = (nextProps: unknown) => boolean;

export function createTryChange<TProps extends Record<string, unknown>>(
  block: BlockInstance<TProps>,
  schema: z.ZodType<TProps>,
  onChange: (next: BlockInstance<TProps>) => void
): TryChange {
  return (nextProps) => {
    const parsed = schema.safeParse(nextProps);
    if (!parsed.success) return false;
    onChange({ ...block, props: parsed.data });
    return true;
  };
}

export function omitKey<TProps extends Record<string, unknown>>(
  props: TProps,
  key: keyof TProps & string
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(props).filter(([name]) => name !== key)
  );
}

export function withOptional<TProps extends Record<string, unknown>>(
  props: TProps,
  key: keyof TProps & string,
  value: string
): Record<string, unknown> {
  const rest = omitKey(props, key);
  return value === "" ? rest : { ...rest, [key]: value };
}

function useDraft(value: string, onCommit: (next: string) => boolean) {
  const [draft, setDraft] = useState(value);
  const [synced, setSynced] = useState(value);
  const [invalid, setInvalid] = useState(false);

  if (value !== synced) {
    setSynced(value);
    setDraft(value);
    setInvalid(false);
  }

  function change(next: string) {
    setDraft(next);
    setInvalid(!onCommit(next));
  }

  return { draft, invalid, change };
}

interface TextFieldProps {
  label: string;
  value: string;
  onCommit: (next: string) => boolean;
  maxLength?: number;
  mono?: boolean;
  hideLabel?: boolean;
}

function InvalidHint({ id, invalid }: { id: string; invalid: boolean }) {
  const t = useTranslations("BlockEditor");
  return (
    <p
      id={id}
      className="min-h-4 text-xs text-destructive"
      aria-live="polite"
    >
      {invalid ? t("invalidHint") : ""}
    </p>
  );
}

export function TextField({
  label,
  value,
  onCommit,
  maxLength,
  mono,
  hideLabel,
}: TextFieldProps) {
  const id = useId();
  const { draft, invalid, change } = useDraft(value, onCommit);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className={hideLabel ? "sr-only" : undefined}>
        {label}
      </Label>
      <Input
        id={id}
        value={draft}
        maxLength={maxLength}
        aria-invalid={invalid}
        aria-describedby={`${id}-hint`}
        className={mono ? "font-mono" : undefined}
        onChange={(event) => change(event.target.value)}
      />
      <InvalidHint id={`${id}-hint`} invalid={invalid} />
    </div>
  );
}

export function TextAreaField({
  label,
  value,
  onCommit,
  maxLength,
  mono,
  hideLabel,
}: TextFieldProps) {
  const id = useId();
  const { draft, invalid, change } = useDraft(value, onCommit);
  return (
    <div className="w-full min-w-0 space-y-1.5">
      <Label htmlFor={id} className={hideLabel ? "sr-only" : undefined}>
        {label}
      </Label>
      <Textarea
        id={id}
        value={draft}
        maxLength={maxLength}
        aria-invalid={invalid}
        aria-describedby={`${id}-hint`}
        className={mono ? "w-full min-w-0 font-mono" : "w-full min-w-0"}
        onChange={(event) => change(event.target.value)}
      />
      <InvalidHint id={`${id}-hint`} invalid={invalid} />
    </div>
  );
}

export interface SelectOption {
  value: string;
  label: string;
}

export function SelectField({
  label,
  value,
  options,
  onValueChange,
  hideLabel,
}: {
  hideLabel?: boolean;
  label: string;
  value: string;
  options: SelectOption[];
  onValueChange: (next: string) => void;
}) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className={hideLabel ? "sr-only" : undefined}>
        {label}
      </Label>
      <Select
        items={options}
        value={value}
        onValueChange={(next) => {
          if (next !== null) onValueChange(next);
        }}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function SwitchField({
  label,
  checked,
  onCheckedChange,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-center gap-3">
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
      <Label htmlFor={id}>{label}</Label>
    </div>
  );
}
