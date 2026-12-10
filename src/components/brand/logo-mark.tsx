/**
 * iNotes brand mark: an ink-drop "i" with a recall loop around the dot.
 * Colors come from theme tokens so the mark follows `src/config/theme.ts`.
 * Decorative by default; pass `title` when the mark stands alone as a link or image.
 */
export function LogoMark({
  className,
  title,
}: {
  className?: string;
  title?: string;
}) {
  const labelled = Boolean(title);
  return (
    <svg
      viewBox="0 0 512 512"
      className={className}
      role={labelled ? "img" : undefined}
      aria-hidden={labelled ? undefined : true}
      aria-label={labelled ? title : undefined}
      focusable="false"
    >
      <rect width="512" height="512" rx="118" fill="var(--foreground)" />
      <path
        d="M112 0V512"
        stroke="var(--primary)"
        strokeOpacity="0.6"
        strokeWidth="3"
      />
      <path
        d="M223 222.7 A78 78 0 1 1 300.7 215.9"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="12"
        strokeLinecap="round"
      />
      <path
        d="M300.7 215.9 l11 -23.6 M300.7 215.9 l25.9 -2.3"
        stroke="var(--accent)"
        strokeWidth="12"
        strokeLinecap="round"
      />
      <path
        d="M228 262 Q228 246 244 244 L272 241 Q288 240 288 256 L292 392 Q292 412 260 412 Q228 412 228 392 Z"
        fill="var(--card)"
      />
      <circle cx="256" cy="152" r="42" fill="var(--primary)" />
    </svg>
  );
}
