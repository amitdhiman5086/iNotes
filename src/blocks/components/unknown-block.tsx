import { useTranslations } from "next-intl";

export function UnknownBlock() {
  const t = useTranslations("Blocks");
  return (
    <div
      role="note"
      className="rounded-lg border border-dashed border-border px-3 py-2 text-sm text-muted-foreground"
    >
      {t("unknownBlock")}
    </div>
  );
}
