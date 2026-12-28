import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";

import { BRAND_NAME } from "@/config/brand";
import { supabase } from "@/integrations/supabase/client";
import { signedInHome } from "@/lib/session-home";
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

/** Concept A: an M that reads as a mine shaft. Wired into the header for now. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#111113" />
      <path
        d="M8 23.5V11.5L16 18.2 24 11.5v12"
        fill="none"
        stroke="#5B8CFF"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    let alive = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (alive) setSignedIn(Boolean(data.session));
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session));
    });
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, []);

  return (
    <Link
      to={signedInHome(signedIn)}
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
