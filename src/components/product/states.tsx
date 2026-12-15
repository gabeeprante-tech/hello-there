import { useEffect, useRef, type ReactNode } from "react";

import { formatInt } from "@/lib/offers";
import { cn } from "@/lib/utils";

export function EmptyState({
  title,
  text,
  children,
  className,
}: {
  title: string;
  text: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("px-2 py-8 text-center", className)}>
      <h3 className="type-h3 text-fg">{title}</h3>
      <p className="mx-auto mt-3 max-w-md text-base text-fg-secondary">{text}</p>
      {children ? <div className="mt-6 flex flex-wrap justify-center gap-2">{children}</div> : null}
    </div>
  );
}

export function StatTile({ value, label }: { value: number; label: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let started = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting || started) return;
        started = true;
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / 700);
          const eased = 1 - (1 - t) ** 3;
          el.textContent = formatInt(Math.round(value * eased));
          if (t < 1) frame = requestAnimationFrame(tick);
        };
        el.textContent = formatInt(0);
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.5 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value]);

  return (
    <div className="min-w-0 text-center">
      <div ref={ref} className="type-num text-[clamp(40px,5vw,56px)] leading-none text-fg">
        {formatInt(value)}
      </div>
      <p className="mt-3 text-sm text-fg-muted">{label}</p>
    </div>
  );
}
