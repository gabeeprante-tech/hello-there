import { Link } from "@tanstack/react-router";

import { BRAND_NAME } from "@/config/brand";
import { cn } from "@/lib/utils";

export const primaryClass =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-accent px-6 text-base font-medium text-on-accent transition-colors hover:bg-accent-hover disabled:pointer-events-none disabled:opacity-40";

export const ghostClass =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full border border-hairline bg-transparent px-5 text-base font-medium text-fg transition-colors hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-40";

export const textLinkClass =
  "inline-flex min-h-11 items-center justify-center gap-1 text-base text-fg-secondary transition-colors hover:text-fg";

export function Spark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true">
      <path
        fill="currentColor"
        d="M10 1.2 11.7 8.3 18.8 10 11.7 11.7 10 18.8 8.3 11.7 1.2 10 8.3 8.3 10 1.2Z"
      />
    </svg>
  );
}

export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#111113" />
      <rect
        x="0.75"
        y="0.75"
        width="30.5"
        height="30.5"
        rx="7.25"
        fill="none"
        stroke="#5B8CFF"
        strokeOpacity="0.55"
      />
      <path
        fill="#5B8CFF"
        d="M16 6.4 17.8 14.2 25.6 16 17.8 17.8 16 25.6 14.2 17.8 6.4 16 14.2 14.2 16 6.4Z"
      />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <Link
      to="/"
      className={cn(
        "inline-flex h-11 items-center gap-2 text-[15px] font-medium tracking-[-0.03em] text-fg",
        className,
      )}
    >
      <Mark className="size-6" />
      {BRAND_NAME}
    </Link>
  );
}

export function Aurora({ size = "lg" }: { size?: "lg" | "sm" }) {
  return (
    <div className="aurora" aria-hidden="true">
      <div className="aurora-wash" />
      <div className="aurora-main" data-size={size === "sm" ? "sm" : undefined} />
      <div className="aurora-grid" />
      <div className="aurora-grain" />
    </div>
  );
}
