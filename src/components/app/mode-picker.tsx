import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Flame, Sparkles, Zap } from "lucide-react";

import {
  ENGINE_MODES,
  METERED_FORMULA_LINE,
  engineModeById,
  engineModeForCap,
  type EngineModeId,
} from "@/lib/metered-tokens";
import { cn } from "@/lib/utils";

const ICONS = {
  flash: Zap,
  pulse: Sparkles,
  apex: Flame,
} as const;

export function ModePicker({
  cap,
  balance,
  balanceReady,
  onCap,
  onNeedTokens,
}: {
  cap: number;
  balance: number;
  balanceReady: boolean;
  onCap: (cap: number) => void;
  onNeedTokens: () => void;
}) {
  const selected = engineModeForCap(cap);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<EngineModeId>(selected?.id ?? "pulse");
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const [box, setBox] = useState({ top: 0, left: 0, width: 320 });

  const choose = useCallback(
    (nextCap: number) => {
      onCap(nextCap);
      setOpen(false);
      triggerRef.current?.focus();
      if (balanceReady && balance < nextCap) onNeedTokens();
    },
    [balance, balanceReady, onCap, onNeedTokens],
  );

  useEffect(() => {
    if (!open) return;
    const place = () => {
      const trigger = triggerRef.current;
      if (!trigger) return;
      const rect = trigger.getBoundingClientRect();
      const width = Math.min(320, window.innerWidth - 32);
      const left = Math.min(Math.max(16, rect.left), window.innerWidth - width - 16);
      const menuHeight = menuRef.current?.offsetHeight ?? 280;
      const below = rect.bottom + 8;
      const top =
        below + menuHeight > window.innerHeight - 8
          ? Math.max(8, rect.top - menuHeight - 8)
          : below;
      setBox({ top, left, width });
    };
    place();
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as Node | null;
      const inside = (target && menuRef.current?.contains(target)) || target === triggerRef.current;
      if (!inside && event.key !== "Escape") return;
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const index = ENGINE_MODES.findIndex((mode) => mode.id === active);
        const delta = event.key === "ArrowDown" ? 1 : -1;
        const next = ENGINE_MODES[(index + delta + ENGINE_MODES.length) % ENGINE_MODES.length];
        if (next) setActive(next.id);
      }
      if (event.key === "Enter" || event.key === " ") {
        const mode = engineModeById(active);
        if (!mode) return;
        event.preventDefault();
        choose(mode.cap);
      }
    };
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onPointer);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onPointer);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [active, choose, open]);

  const Icon = selected ? ICONS[selected.id] : Sparkles;
  const label = selected ? `${selected.name} · até ${selected.cap}` : `até ${cap}`;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`Modo de mineração: ${label}`}
        className="flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-white/90 hover:bg-white/[0.07]"
        onClick={() => {
          setActive(selected?.id ?? "pulse");
          setOpen((value) => !value);
        }}
      >
        <Icon aria-hidden="true" className="size-3.5 shrink-0 text-accent" />
        <span className="truncate">{label}</span>
        <ChevronDown aria-hidden="true" className="size-3.5 shrink-0 text-white/50" />
      </button>
      {open &&
        createPortal(
          <div
            ref={menuRef}
            id={listId}
            role="listbox"
            aria-label="Modo de mineração"
            className="fixed z-[80] max-w-[calc(100vw-2rem)] rounded-2xl border border-white/[0.1] bg-[#111318]/95 p-1.5 shadow-2xl backdrop-blur-xl"
            style={{ top: box.top, left: box.left, width: box.width }}
          >
            {ENGINE_MODES.map((mode) => {
              const ModeIcon = ICONS[mode.id];
              const locked = balanceReady && balance < mode.cap;
              const checked = mode.cap === cap;
              return (
                <button
                  key={mode.id}
                  type="button"
                  role="option"
                  aria-selected={checked}
                  className={cn(
                    "flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left",
                    active === mode.id ? "bg-white/[0.06]" : "hover:bg-white/[0.04]",
                  )}
                  onMouseEnter={() => setActive(mode.id)}
                  onClick={() => choose(mode.cap)}
                >
                  <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-white/[0.05] text-accent">
                    <ModeIcon aria-hidden="true" className="size-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-fg">{mode.name}</span>
                      {mode.tag && (
                        <span className="rounded-full bg-white/[0.06] px-1.5 py-0.5 text-[10px] text-fg-muted">
                          {mode.tag}
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block text-xs text-fg-muted">{mode.subtitle}</span>
                    {locked && (
                      <span className="mt-1 block text-[11px] text-fg-muted">Recarregar</span>
                    )}
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5 pt-0.5">
                    <span className="type-num rounded-full border border-white/[0.08] px-1.5 py-0.5 text-[10px] text-fg-secondary">
                      até {mode.cap}
                    </span>
                    {checked && <Check aria-hidden="true" className="size-3.5 text-accent" />}
                  </span>
                </button>
              );
            })}
            <p className="mt-1 border-t border-white/[0.08] px-2.5 pb-1 pt-2 text-[11px] leading-snug text-fg-muted">
              {METERED_FORMULA_LINE}
            </p>
          </div>,
          document.body,
        )}
    </>
  );
}

export function ModeBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex rounded-full border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[11px] text-fg-secondary">
      {label}
    </span>
  );
}
