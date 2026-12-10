import type { ReactNode } from "react";

export function EmptyState({
  message,
  children,
}: {
  message: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
      <svg
        viewBox="0 0 64 48"
        className="h-12 w-16 text-muted-foreground"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="8" y="8" width="40" height="28" rx="3" />
        <path d="M16 18h24M16 25h14" />
        <path d="M44 40l12-12 4 4-12 12-5 1z" />
      </svg>
      <p className="font-hand text-2xl font-bold text-foreground">{message}</p>
      {children}
    </div>
  );
}
