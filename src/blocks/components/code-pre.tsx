import { useTranslations } from "next-intl";

export function CodePre({
  code,
  label,
}: {
  code: string;
  label?: string;
}) {
  const t = useTranslations("Blocks");

  return (
    <pre
      role="region"
      tabIndex={0}
      aria-label={label ?? t("typeCode")}
      className="overflow-x-auto p-3 font-mono text-sm leading-relaxed text-foreground"
    >
      <code>{code}</code>
    </pre>
  );
}
